"""Admin dashboard endpoints: sign-in, account settings, stats and records.

Every route needs the X-API-Key header (only the Next.js server has it); all
routes except login also need an admin session token.
"""

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, Response, status

from app.api.deps import CurrentAdminSession, DbSession
from app.core.passwords import verify_password
from app.core.security import require_api_key
from app.models.contact import ContactStatus
from app.schemas.admin import (
    AdminMe,
    AdminRead,
    ChangePasswordRequest,
    DashboardStats,
    ForgotPasswordRequest,
    LoginRequest,
    LoginResponse,
    ResetPasswordRequest,
)
from app.schemas.contact import ContactList, ContactRead, ContactUpdate
from app.schemas.content import NoteCreate, NoteRead, ReplyCreate
from app.services import admin_service, contact_service, content_service, mailer
from app.services.periods import Period, get_timezone

router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(require_api_key)])


@router.post("/auth/login", response_model=LoginResponse)
def login(payload: LoginRequest, db: DbSession):
    admin = admin_service.authenticate(db, payload.email, payload.password)
    if admin is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Incorrect email or password.")
    token, session = admin_service.create_session(db, admin)
    return LoginResponse(token=token, expires_at=session.expires_at, admin=AdminRead.model_validate(admin))


@router.post("/auth/forgot-password", status_code=status.HTTP_202_ACCEPTED)
def forgot_password(payload: ForgotPasswordRequest, db: DbSession, background: BackgroundTasks):
    """Email a reset link to the admin. Same answer whether or not the address exists."""
    admin = admin_service.get_admin_by_email(db, payload.email)
    if admin is not None and admin.is_active:
        background.add_task(admin_service.send_reset_email, admin.id)
    return {"detail": "If that email belongs to an admin, a reset link is on its way."}


@router.post("/auth/reset-password", status_code=status.HTTP_204_NO_CONTENT)
def reset_password(payload: ResetPasswordRequest, db: DbSession):
    admin = admin_service.admin_for_reset_token(db, payload.token)
    if admin is None:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "This reset link is invalid or has expired. Please request a new one.")
    admin_service.reset_password(db, admin, payload.new_password)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/auth/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(session: CurrentAdminSession, db: DbSession):
    admin_service.end_session(db, session)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/auth/me", response_model=AdminMe)
def me(session: CurrentAdminSession):
    data = AdminRead.model_validate(session.admin).model_dump()
    return AdminMe(**data, timezone=str(get_timezone()))


@router.post("/auth/change-password", status_code=status.HTTP_204_NO_CONTENT)
def change_password(payload: ChangePasswordRequest, session: CurrentAdminSession, db: DbSession):
    admin = session.admin
    if not verify_password(payload.current_password, admin.password_hash):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Your current password is incorrect.")
    admin_service.change_password(db, admin, payload.new_password, keep_session_id=session.id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/stats", response_model=DashboardStats)
def stats(_: CurrentAdminSession, db: DbSession):
    return contact_service.contact_stats(db)


@router.get("/contacts", response_model=ContactList)
def list_contacts(
    _: CurrentAdminSession,
    db: DbSession,
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    status_filter: ContactStatus | None = Query(None, alias="status"),
    q: str | None = Query(None, max_length=200),
    period: Period | None = Query(None),
    source: str | None = Query(None, max_length=50),
):
    items, total = contact_service.list_contacts(
        db,
        limit=limit,
        offset=offset,
        status=status_filter,
        search=(q or "").strip() or None,
        period=period,
        source=(source or "").strip() or None,
    )
    return ContactList(items=items, total=total, limit=limit, offset=offset)


def _contact_or_404(db, contact_id: int):
    contact = contact_service.get_contact(db, contact_id)
    if contact is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Record not found.")
    return contact


@router.get("/contacts/{contact_id}", response_model=ContactRead)
def get_contact(contact_id: int, _: CurrentAdminSession, db: DbSession):
    return _contact_or_404(db, contact_id)


@router.post("/contacts/{contact_id}/status", response_model=ContactRead)
def set_contact_status(contact_id: int, payload: ContactUpdate, _: CurrentAdminSession, db: DbSession):
    """Move a record through new → contacted → closed (or mark it spam)."""
    return contact_service.update_status(db, _contact_or_404(db, contact_id), payload.status)


@router.post("/contacts/{contact_id}/delete", status_code=status.HTTP_204_NO_CONTENT)
def delete_contact(contact_id: int, _: CurrentAdminSession, db: DbSession):
    contact_service.delete_contact(db, _contact_or_404(db, contact_id))
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# ---- Notes, replies and export ------------------------------------------------------

@router.post("/contacts/{contact_id}/publish-testimonial", status_code=status.HTTP_201_CREATED)
def publish_testimonial(contact_id: int, _: CurrentAdminSession, db: DbSession):
    """Turn a feedback the client allowed us to show into a Happy clients card."""
    contact = _contact_or_404(db, contact_id)
    details = contact.details or {}
    if contact.source != "feedback" or details.get("consent") is not True:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "The client did not allow this feedback to be shown.")
    quote = str(details.get("liked") or contact.message).strip()[:1000]
    rating = details.get("rating")
    website = str(details.get("website") or "")
    data = {
        "quote": quote,
        "name": contact.name,
        "company": str(details.get("business") or "")[:300],
        "project": str(details.get("service") or "")[:300],
        "rating": rating if isinstance(rating, int) and 1 <= rating <= 5 else 5,
        "website": website if website.startswith(("https://", "http://")) else "",
    }
    item = content_service.create_item(db, "testimonials", data, published=True)
    return {"id": item.id}


@router.get("/contacts/{contact_id}/notes", response_model=list[NoteRead])
def list_notes(contact_id: int, _: CurrentAdminSession, db: DbSession):
    return contact_service.list_notes(db, _contact_or_404(db, contact_id))


@router.post("/contacts/{contact_id}/notes", response_model=NoteRead, status_code=status.HTTP_201_CREATED)
def add_note(contact_id: int, payload: NoteCreate, session: CurrentAdminSession, db: DbSession):
    contact = _contact_or_404(db, contact_id)
    return contact_service.add_note(db, contact, payload.body, author=session.admin.name)


@router.post("/contacts/{contact_id}/notes/{note_id}/delete", status_code=status.HTTP_204_NO_CONTENT)
def delete_note(contact_id: int, note_id: int, _: CurrentAdminSession, db: DbSession):
    contact_service.delete_note(db, _contact_or_404(db, contact_id), note_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/contacts/{contact_id}/reply", response_model=NoteRead, status_code=status.HTTP_201_CREATED)
def reply(contact_id: int, payload: ReplyCreate, session: CurrentAdminSession, db: DbSession):
    """Email the customer from the business address and keep a copy on the record."""
    contact = _contact_or_404(db, contact_id)
    if not mailer.is_configured():
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Email sending is not set up yet.")
    return contact_service.send_reply(db, contact, payload.subject, payload.body, author=session.admin.name)


@router.get("/contacts-export")
def export_contacts(
    _: CurrentAdminSession,
    db: DbSession,
    status_filter: ContactStatus | None = Query(None, alias="status"),
    q: str | None = Query(None, max_length=200),
    period: Period | None = Query(None),
    source: str | None = Query(None, max_length=50),
):
    """All matching records as CSV (opens in Excel)."""
    body = contact_service.export_csv(
        db,
        status=status_filter,
        search=(q or "").strip() or None,
        period=period,
        source=(source or "").strip() or None,
    )
    return Response(
        content=body,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="enquiries.csv"'},
    )
