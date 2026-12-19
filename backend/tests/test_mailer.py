import json

from app.core.config import settings
from app.services import mailer


def _configure(monkeypatch, **values):
    defaults = {
        "hostinger_mail_token": "",
        "hostinger_mailbox_id": "",
        "resend_api_key": "",
        "careers_resend_api_key": "",
        "notify_from": "",
    }
    for key, value in {**defaults, **values}.items():
        monkeypatch.setattr(settings, key, value)


def test_email_off_when_nothing_is_set(monkeypatch):
    _configure(monkeypatch)
    assert not mailer.is_configured()
    assert mailer.send_email(to="a@example.com", subject="s", text="t") is False


def test_hostinger_mail_api_is_used_when_set(monkeypatch):
    _configure(
        monkeypatch,
        hostinger_mail_token="tok",
        hostinger_mailbox_id="ACabc123",
        resend_api_key="re_x",
        notify_from="Sunrise Tech Origin <info@sunrisetechorigin.com>",
    )
    calls = []
    monkeypatch.setattr(mailer, "_post", lambda url, payload, headers: calls.append((url, payload, headers)) or b"")
    assert mailer.is_configured() and mailer.provider() == "hostinger"
    assert mailer.send_email(to="c@example.com", subject="Hi", text="Body", reply_to="x@example.com")
    url, payload, headers = calls[0]
    assert url == "https://api.mail.hostinger.com/api/v1/mailboxes/ACabc123/send"
    assert payload == {"to": ["c@example.com"], "subject": "Hi", "text": "Body", "displayName": "Sunrise Tech Origin"}
    assert headers["Authorization"] == "Bearer tok"


def test_resend_used_without_hostinger(monkeypatch):
    _configure(monkeypatch, resend_api_key="re_x", notify_from="S <n@sunrisetechorigin.com>")
    calls = []

    def fake_post(url, payload, headers):
        calls.append((url, payload))
        return json.dumps({"id": "1"}).encode()

    monkeypatch.setattr(mailer, "_post", fake_post)
    assert mailer.send_email(to="c@example.com", subject="Hi", text="Body", reply_to="x@example.com")
    assert calls[0][0] == "https://api.resend.com/emails" and calls[0][1]["reply_to"] == "x@example.com"


def test_send_failure_is_reported_not_raised(monkeypatch):
    _configure(monkeypatch, hostinger_mail_token="tok", hostinger_mailbox_id="ACabc123")

    def boom(*_):
        raise OSError("down")

    monkeypatch.setattr(mailer, "_post", boom)
    assert mailer.send_email(to="c@example.com", subject="Hi", text="Body") is False
