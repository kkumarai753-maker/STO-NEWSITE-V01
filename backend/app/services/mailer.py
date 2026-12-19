"""Outgoing email (new-submission alerts and replies to customers).

Two providers, whichever is configured (Hostinger first):

* Hostinger Mail API: HOSTINGER_MAIL_TOKEN + HOSTINGER_MAILBOX_ID. Mail is sent
  from that Hostinger Email mailbox; the display name comes from NOTIFY_FROM.
* Resend: RESEND_API_KEY + NOTIFY_FROM (sender on a domain verified in Resend).

Failures are logged and reported, never raised into the request that triggered them.
"""

import json
import logging
from email.utils import parseaddr
from urllib import request

from app.core.config import settings

log = logging.getLogger(__name__)

HOSTINGER_MAIL_API = "https://api.mail.hostinger.com/api/v1"


def api_key() -> str:
    return settings.resend_api_key or settings.careers_resend_api_key


def _hostinger_ready() -> bool:
    return bool(settings.hostinger_mail_token and settings.hostinger_mailbox_id)


def _resend_ready() -> bool:
    return bool(api_key() and settings.notify_from)


def is_configured() -> bool:
    return _hostinger_ready() or _resend_ready()


def provider() -> str:
    return "hostinger" if _hostinger_ready() else "resend" if _resend_ready() else ""


def sender_label() -> str:
    return settings.notify_from


def _post(url: str, payload: dict, headers: dict) -> bytes:
    req = request.Request(url, data=json.dumps(payload).encode(), headers=headers, method="POST")
    with request.urlopen(req, timeout=15) as response:
        return response.read()


def _send_hostinger(to: str, subject: str, text: str) -> bool:
    name = parseaddr(settings.notify_from)[0] or "Sunrise Tech Origin"
    payload = {"to": [to], "subject": subject[:200], "text": text, "displayName": name}
    headers = {
        "Authorization": "Bearer " + settings.hostinger_mail_token,
        "Content-Type": "application/json",
        "Accept": "application/json",
    }
    _post(f"{HOSTINGER_MAIL_API}/mailboxes/{settings.hostinger_mailbox_id}/send", payload, headers)
    return True  # 204: accepted for delivery


def _send_resend(to: str, subject: str, text: str, reply_to: str | None, idempotency_key: str | None) -> bool:
    payload: dict = {"from": settings.notify_from, "to": [to], "subject": subject[:200], "text": text}
    if reply_to:
        payload["reply_to"] = reply_to
    headers = {"Authorization": "Bearer " + api_key(), "Content-Type": "application/json"}
    if idempotency_key:
        headers["Idempotency-Key"] = idempotency_key
    return bool(json.loads(_post("https://api.resend.com/emails", payload, headers)).get("id"))


def send_email(*, to: str, subject: str, text: str, reply_to: str | None = None, idempotency_key: str | None = None) -> bool:
    if not is_configured() or not to:
        return False
    try:
        if _hostinger_ready():
            # The Mail API has no Reply-To; replies go to the sending mailbox.
            return _send_hostinger(to, subject, text)
        return _send_resend(to, subject, text, reply_to, idempotency_key)
    except Exception as exc:  # noqa: BLE001
        log.warning("Email to %s failed: %s", to.split("@")[-1], exc)
        return False
