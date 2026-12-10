"""Scheduled jobs called by the host's scheduler (Vercel Cron).

Vercel sends `Authorization: Bearer <CRON_SECRET>`; without a configured
secret the endpoint is closed.
"""

import hmac

from fastapi import APIRouter, Header, HTTPException

from app.api.deps import DbSession
from app.core.config import settings
from app.services.careers import purge_expired

router = APIRouter(prefix="/cron", tags=["cron"])


@router.get("/purge-careers")
def purge_careers(db: DbSession, authorization: str = Header("")):
    expected = f"Bearer {settings.cron_secret}"
    if not settings.cron_secret or not hmac.compare_digest(authorization.encode(), expected.encode()):
        raise HTTPException(401, "Unauthorized.")
    return {"deleted": purge_expired(db)}
