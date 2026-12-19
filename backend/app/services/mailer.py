"""Outgoing email (new-submission alerts and replies to customers) via Resend.

Email stays off until RESEND_API_KEY and NOTIFY_FROM are set; the sender address
must be on a domain verified in Resend. Failures are logged and reported, never
raised into the request that triggered them.
"""

import json
import logging
from urllib import request

from app.core.config import settings

log = logging.getLogger(__name__)


def api_key() -> str:
    return settings.resend_api_key or settings.careers_resend_api_key


def is_configured() -> bool:
    return bool(api_key() and settings.notify_from)


def send_email(*, to: str, subject: str, text: str, reply_to: str | None = None, idempotency_key: str | None = None) -> bool:
    if not is_configured() or not to:
        return False
    payload: dict = {"from": settings.notify_from, "to": [to], "subject": subject[:200], "text": text}
    if reply_to:
        payload["reply_to"] = reply_to
    headers = {"Authorization": "Bearer " + api_key(), "Content-Type": "application/json"}
    if idempotency_key:
        headers["Idempotency-Key"] = idempotency_key
    req = request.Request(
        "https://api.resend.com/emails", data=json.dumps(payload).encode(), headers=headers, method="POST"
    )
    try:
        with request.urlopen(req, timeout=15) as response:
            return bool(json.loads(response.read()).get("id"))
    except Exception as exc:  # noqa: BLE001
        log.warning("Email to %s failed: %s", to.split("@")[-1], exc)
        return False
