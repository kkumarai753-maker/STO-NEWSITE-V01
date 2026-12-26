"""Admin accounts, sign-in sessions and password reset links."""

import base64
import hashlib
import hmac
import logging
from datetime import datetime, timedelta, timezone

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.passwords import DUMMY_HASH, hash_password, hash_token, new_session_token, verify_password
from app.models.admin import AdminSession, AdminUser

log = logging.getLogger(__name__)


def get_admin_by_email(db: Session, email: str) -> AdminUser | None:
    return db.scalar(select(AdminUser).where(func.lower(AdminUser.email) == email.strip().lower()))


def authenticate(db: Session, email: str, password: str) -> AdminUser | None:
    admin = get_admin_by_email(db, email)
    if admin is None:
        verify_password(password, DUMMY_HASH)  # same timing as a wrong password
        return None
    if not verify_password(password, admin.password_hash) or not admin.is_active:
        return None
    return admin


def create_session(db: Session, admin: AdminUser) -> tuple[str, AdminSession]:
    now = datetime.now(timezone.utc)
    # Housekeeping: drop this admin's expired sessions.
    db.execute(delete(AdminSession).where(AdminSession.admin_id == admin.id, AdminSession.expires_at <= now))
    token = new_session_token()
    session = AdminSession(
        admin_id=admin.id,
        token_hash=hash_token(token),
        expires_at=now + timedelta(hours=settings.admin_session_hours),
    )
    admin.last_login_at = now
    db.add(session)
    db.commit()
    db.refresh(session)
    db.refresh(admin)
    return token, session


def get_session(db: Session, token: str) -> AdminSession | None:
    return db.scalar(
        select(AdminSession)
        .join(AdminSession.admin)
        .where(
            AdminSession.token_hash == hash_token(token),
            AdminSession.expires_at > datetime.now(timezone.utc),
            AdminUser.is_active.is_(True),
        )
    )


def end_session(db: Session, session: AdminSession) -> None:
    db.delete(session)
    db.commit()


def change_password(db: Session, admin: AdminUser, new_password: str, keep_session_id: int) -> None:
    """Set a new password and sign out every other browser."""
    admin.password_hash = hash_password(new_password)
    admin.password_changed_at = datetime.now(timezone.utc)
    db.execute(
        delete(AdminSession).where(AdminSession.admin_id == admin.id, AdminSession.id != keep_session_id)
    )
    db.commit()
    db.refresh(admin)


def create_or_reset_admin(db: Session, email: str, password: str, name: str = "") -> tuple[AdminUser, bool]:
    """Used by the CLI. Returns (admin, created)."""
    admin = get_admin_by_email(db, email)
    created = admin is None
    if admin is None:
        admin = AdminUser(email=email.strip().lower(), name=name, password_hash=hash_password(password))
        db.add(admin)
    else:
        admin.password_hash = hash_password(password)
        admin.password_changed_at = datetime.now(timezone.utc)
        admin.is_active = True
        if name:
            admin.name = name
        db.execute(delete(AdminSession).where(AdminSession.admin_id == admin.id))
    db.commit()
    db.refresh(admin)
    return admin, created


# ---- Forgot password -------------------------------------------------------------------
# A reset link carries "<admin id>.<expiry>" signed with the server secret and the
# admin's current password hash. It needs no table: it stops working once it expires
# or as soon as the password changes (so it can be used only once).

def _reset_secret() -> bytes:
    return ("admin-password-reset:" + settings.api_key).encode()


def _reset_signature(payload: str, password_hash: str) -> str:
    digest = hmac.new(_reset_secret(), f"{payload}|{password_hash}".encode(), hashlib.sha256).digest()
    return base64.urlsafe_b64encode(digest).decode().rstrip("=")


def make_reset_token(admin: AdminUser, now: datetime | None = None) -> str:
    expires = int(((now or datetime.now(timezone.utc)) + timedelta(minutes=settings.admin_reset_minutes)).timestamp())
    payload = f"{admin.id}.{expires}"
    return f"{payload}.{_reset_signature(payload, admin.password_hash)}"


def admin_for_reset_token(db: Session, token: str) -> AdminUser | None:
    try:
        admin_id, expires, signature = token.strip().split(".")
        admin_id_int, expires_int = int(admin_id), int(expires)
    except (ValueError, AttributeError):
        return None
    if expires_int < datetime.now(timezone.utc).timestamp():
        return None
    admin = db.get(AdminUser, admin_id_int)
    if admin is None or not admin.is_active:
        return None
    expected = _reset_signature(f"{admin_id}.{expires}", admin.password_hash)
    return admin if hmac.compare_digest(expected, signature) else None


def reset_password(db: Session, admin: AdminUser, new_password: str) -> None:
    """Set a new password from a reset link and sign out every browser."""
    admin.password_hash = hash_password(new_password)
    admin.password_changed_at = datetime.now(timezone.utc)
    db.execute(delete(AdminSession).where(AdminSession.admin_id == admin.id))
    db.commit()


def send_reset_email(admin_id: int) -> None:
    """Runs after the response is sent, so the reply never reveals whether the email exists."""
    from app.db.session import SessionLocal
    from app.services import mailer

    if not settings.api_key:
        log.error("Password reset requested but API_KEY is not set; no link sent.")
        return
    with SessionLocal() as db:
        admin = db.get(AdminUser, admin_id)
        if admin is None or not admin.is_active:
            return
        link = f"{settings.admin_reset_url}?token={make_reset_token(admin)}"
        sent = mailer.send_email(
            to=admin.email,
            subject="Reset your admin password - Sunrise Tech Origin",
            text="\n".join(
                [
                    f"Hello {admin.name or 'there'},",
                    "",
                    "Someone (hopefully you) asked to reset the password for the Sunrise Tech Origin admin panel.",
                    "Open this link to choose a new password:",
                    "",
                    link,
                    "",
                    f"The link works once and expires in {settings.admin_reset_minutes} minutes.",
                    "If you didn't ask for this, ignore this email: your password stays the same.",
                ]
            ),
        )
        if not sent:
            log.error("Password reset email could not be sent (is email set up on the backend?).")
