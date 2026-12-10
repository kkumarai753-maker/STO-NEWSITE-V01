"""Start-up tasks for hosts without a start-up script (Vercel).

Both run only when configured, and both are safe to repeat: migrations are a
no-op once applied, and the first admin is created only while none exists.
"""

import logging
from pathlib import Path

from sqlalchemy import create_engine, select, text
from sqlalchemy.orm import Session
from sqlalchemy.pool import NullPool

from app.core.config import settings

log = logging.getLogger(__name__)
BACKEND_DIR = Path(__file__).resolve().parents[2]
# Any fixed number: serialises migrations when several cold starts happen at once.
MIGRATION_LOCK_ID = 726153


def run_migrations() -> None:
    from alembic import command
    from alembic.config import Config

    config = Config(str(BACKEND_DIR / "alembic.ini"))
    config.set_main_option("script_location", str(BACKEND_DIR / "alembic"))
    engine = create_engine(settings.database_url, poolclass=NullPool)
    with engine.connect() as lock:
        lock.execute(text("SELECT pg_advisory_lock(:id)"), {"id": MIGRATION_LOCK_ID})
        try:
            command.upgrade(config, "head")
        finally:
            lock.execute(text("SELECT pg_advisory_unlock(:id)"), {"id": MIGRATION_LOCK_ID})
    engine.dispose()


def create_first_admin() -> None:
    from app.models.admin import AdminUser
    from app.schemas.admin import PASSWORD_MIN
    from app.services import admin_service

    email = settings.admin_bootstrap_email.strip().lower()
    password = settings.admin_bootstrap_password
    if not email or not password:
        return
    if len(password) < PASSWORD_MIN:
        log.error("ADMIN_BOOTSTRAP_PASSWORD is shorter than %s characters; no admin created.", PASSWORD_MIN)
        return
    engine = create_engine(settings.database_url, poolclass=NullPool)
    with Session(engine) as db:
        if db.scalar(select(AdminUser.id).limit(1)) is None:
            admin_service.create_or_reset_admin(db, email, password, settings.admin_bootstrap_name)
            log.warning("Created the first admin (%s).", email)
    engine.dispose()


def prepare() -> None:
    """Run the configured start-up tasks; log failures instead of crashing, so /health still answers."""
    try:
        if settings.auto_migrate:
            run_migrations()
        create_first_admin()
    except Exception:  # noqa: BLE001
        log.exception("Start-up database preparation failed.")
