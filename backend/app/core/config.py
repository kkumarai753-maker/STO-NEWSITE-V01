"""Application settings, read from environment variables (or a .env file)."""

from functools import lru_cache

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "Sunrise Tech Origin API"
    environment: str = "development"
    api_v1_prefix: str = "/api/v1"

    # postgresql+psycopg://USER:PASSWORD@HOST:PORT/DB
    database_url: str = "postgresql+psycopg://sunrise:sunrise@localhost:5433/sunrise"

    # Shared secret the Next.js server sends in the X-API-Key header.
    # Empty disables the check (development only).
    api_key: str = ""

    # Browser origins allowed by CORS. The website calls the API server-to-server,
    # so this is only needed for an admin UI or local tooling.
    cors_origins: list[str] = Field(default_factory=lambda: ["http://localhost:3000"])

    # How long an admin dashboard sign-in lasts.
    admin_session_hours: int = Field(default=12, ge=1, le=24 * 30)
    # "Forgot password" links: where they point and how long they work.
    admin_reset_url: str = "https://sunrisetechorigin.com/admin/reset-password"
    admin_reset_minutes: int = Field(default=30, ge=5, le=24 * 60)

    # IANA time zone that defines "today" and "this month" on the dashboard.
    timezone: str = "Asia/Kolkata"

    # Serverless hosts (Vercel) have no start-up script: when true, the API
    # applies database migrations itself on a cold start (under a Postgres lock).
    auto_migrate: bool = False
    # First admin, created on start-up only while no admin exists yet. Remove the
    # password from the host's settings after the first sign-in.
    admin_bootstrap_email: str = ""
    admin_bootstrap_password: str = ""
    admin_bootstrap_name: str = "Admin"
    # Secret Vercel Cron sends to the scheduled clean-up endpoint.
    cron_secret: str = ""

    # Recruitment stays inactive until reviewed policies exist. CVs are stored in
    # the database; careers_storage_dir is no longer used.
    careers_enabled: bool = False
    careers_storage_dir: str = ""
    careers_retention_days: int = Field(default=0, ge=0, le=3650)
    careers_privacy_approved: bool = False
    careers_retention_schedule_confirmed: bool = False
    careers_email_enabled: bool = False
    careers_templates_approved: bool = False
    careers_sender: str = ""
    # Where application emails go (the hiring inbox).
    careers_recipient: str = "info@sunrisetechorigin.com"
    careers_resend_api_key: str = ""

    # Outgoing email for new-submission alerts and replies from the admin panel
    # (Resend). Off until both are set; NOTIFY_FROM must be on a verified domain,
    # e.g. "Sunrise Tech Origin <hello@sunrisetechorigin.com>". NOTIFY_TO is the
    # default alert inbox; the admin panel can change it.
    resend_api_key: str = ""
    notify_from: str = ""
    # Alternative to Resend: send from a Hostinger Email mailbox via the Hostinger
    # Mail API. Used when both are set (token from hPanel > Agentic Mail > API
    # access, or the Hostinger API's mail token endpoint; mailbox resource id "AC...").
    hostinger_mail_token: str = ""
    hostinger_mailbox_id: str = ""
    notify_to: str = "info@sunrisetechorigin.com"

    @field_validator("database_url")
    @classmethod
    def use_psycopg_driver(cls, value: str) -> str:
        """Hosted Postgres (Neon, Supabase, Vercel) hands out postgres:// URLs; SQLAlchemy needs the driver named."""
        for prefix in ("postgres://", "postgresql://"):
            if value.startswith(prefix):
                return "postgresql+psycopg://" + value[len(prefix):]
        return value

    @property
    def is_production(self) -> bool:
        return self.environment == "production"


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
