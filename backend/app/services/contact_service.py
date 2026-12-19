"""Database operations for contact submissions."""

import csv
import io
from datetime import datetime, timedelta, timezone

from sqlalchemy import distinct, func, or_, select
from fastapi import HTTPException, status as http_status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.session import SessionLocal
from app.models.content import ContactNote, SiteSetting
from app.services import mailer

from app.models.contact import ContactStatus, ContactSubmission
from app.schemas.admin import ContactTotals, DashboardStats, DayCount, SourceCount, StatusCount
from app.schemas.contact import ContactCreate
from app.services.periods import Period, get_timezone, period_range, start_of_today

DAILY_CHART_DAYS = 14


def create_contact(db: Session, data: ContactCreate) -> ContactSubmission:
    contact = ContactSubmission(**data.model_dump(exclude={"phone"}), phone=data.phone or None)
    db.add(contact)
    db.commit()
    db.refresh(contact)
    return contact


def _escape_like(value: str) -> str:
    return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def _filtered_query(
    *,
    status: ContactStatus | None = None,
    search: str | None = None,
    period: Period | None = None,
    source: str | None = None,
):
    query = select(ContactSubmission)
    if source is not None:
        query = query.where(ContactSubmission.source == source)
    if status is not None:
        query = query.where(ContactSubmission.status == status)
    if search:
        pattern = f"%{_escape_like(search)}%"
        query = query.where(
            or_(
                *(
                    column.ilike(pattern, escape="\\")
                    for column in (
                        ContactSubmission.name,
                        ContactSubmission.email,
                        ContactSubmission.phone,
                        ContactSubmission.message,
                    )
                )
            )
        )
    if period is not None:
        start, end = period_range(period, get_timezone())
        query = query.where(ContactSubmission.created_at >= start)
        if end is not None:
            query = query.where(ContactSubmission.created_at < end)
    return query


def list_contacts(
    db: Session,
    *,
    limit: int,
    offset: int,
    status: ContactStatus | None = None,
    search: str | None = None,
    period: Period | None = None,
    source: str | None = None,
) -> tuple[list[ContactSubmission], int]:
    query = _filtered_query(status=status, search=search, period=period, source=source)
    total = db.scalar(select(func.count()).select_from(query.subquery())) or 0
    rows = db.scalars(
        query.order_by(ContactSubmission.created_at.desc(), ContactSubmission.id.desc())
        .limit(limit)
        .offset(offset)
    ).all()
    return list(rows), total


def _csv_cell(value) -> str:
    """Neutralise spreadsheet formulas (=, +, -, @) so a submitted message can't run in Excel."""
    text = "" if value is None else str(value)
    return "'" + text if text[:1] in ("=", "+", "-", "@", "\t", "\r") else text


def export_csv(db: Session, **filters) -> str:
    tz = get_timezone()
    out = io.StringIO()
    writer = csv.writer(out)
    writer.writerow(["ID", "Received", "Form", "Status", "Name", "Email", "Phone", "Message"])
    rows = db.scalars(
        _filtered_query(**filters).order_by(ContactSubmission.created_at.desc(), ContactSubmission.id.desc())
    )
    for c in rows:
        writer.writerow(
            [
                c.id,
                _as_utc(c.created_at).astimezone(tz).strftime("%Y-%m-%d %H:%M"),
                _csv_cell(c.source),
                c.status.value,
                _csv_cell(c.name),
                _csv_cell(c.email),
                _csv_cell(c.phone),
                _csv_cell(c.message),
            ]
        )
    # A BOM makes Excel read the file as UTF-8 (names in Hindi etc. stay intact).
    return "\ufeff" + out.getvalue()


# ---- Notes and replies ----------------------------------------------------------------

def list_notes(db: Session, contact: ContactSubmission) -> list[ContactNote]:
    return list(
        db.scalars(
            select(ContactNote).where(ContactNote.contact_id == contact.id).order_by(ContactNote.created_at, ContactNote.id)
        )
    )


def add_note(db: Session, contact: ContactSubmission, body: str, *, author: str, kind: str = "note", subject: str = "") -> ContactNote:
    note = ContactNote(contact_id=contact.id, kind=kind, subject=subject, body=body, author=author[:100])
    db.add(note)
    db.commit()
    db.refresh(note)
    return note


def delete_note(db: Session, contact: ContactSubmission, note_id: int) -> None:
    note = db.get(ContactNote, note_id)
    if note is None or note.contact_id != contact.id:
        raise HTTPException(http_status.HTTP_404_NOT_FOUND, "Note not found.")
    if note.kind == "reply":
        raise HTTPException(http_status.HTTP_400_BAD_REQUEST, "Sent replies are kept as a record.")
    db.delete(note)
    db.commit()


def send_reply(db: Session, contact: ContactSubmission, subject: str, body: str, *, author: str) -> ContactNote:
    if not mailer.send_email(to=contact.email, subject=subject, text=body, reply_to=_alert_recipient(db) or None):
        raise HTTPException(http_status.HTTP_502_BAD_GATEWAY, "The email could not be sent. Please try again.")
    if contact.status == ContactStatus.new:
        contact.status = ContactStatus.contacted
    return add_note(db, contact, body, author=author, kind="reply", subject=subject)


# ---- New-submission alerts ------------------------------------------------------------

def _notification_settings(db: Session) -> dict:
    row = db.get(SiteSetting, "notifications")
    return row.value if row else {}


def _alert_recipient(db: Session) -> str:
    return _notification_settings(db).get("recipient") or settings.notify_to


def send_alert(contact_id: int) -> None:
    """Runs after the response is sent (BackgroundTasks), with its own session."""
    if not mailer.is_configured():
        return
    with SessionLocal() as db:
        contact = db.get(ContactSubmission, contact_id)
        if contact is None:
            return
        prefs = _notification_settings(db)
        if prefs.get("enabled") is False or contact.source not in prefs.get("forms", [contact.source]):
            return
        kind = "feedback" if contact.source == "feedback" else "enquiry"
        lines = [
            f"New {kind} from the website ({contact.source} form).",
            "",
            f"Name:  {contact.name}",
            f"Email: {contact.email}",
            f"Phone: {contact.phone or '-'}",
            "",
            contact.message,
            "",
            "Open the admin panel to reply or update its status.",
        ]
        mailer.send_email(
            to=_alert_recipient(db),
            subject=f"New {kind}: {contact.name}",
            text="\n".join(lines),
            reply_to=contact.email,
            idempotency_key=f"contact-alert-{contact.id}",
        )


def _auto_reply_defaults() -> dict:
    from app.schemas.content import NotificationSettings

    return NotificationSettings().model_dump()


def send_auto_reply(contact_id: int) -> None:
    """Thank-you email to the customer (runs after the response, like the alert)."""
    if not mailer.is_configured():
        return
    with SessionLocal() as db:
        contact = db.get(ContactSubmission, contact_id)
        if contact is None or not contact.email or contact.status == ContactStatus.spam:
            return
        prefs = {**_auto_reply_defaults(), **_notification_settings(db)}
        if not prefs.get("auto_reply") or contact.source not in prefs.get("auto_reply_forms", []):
            return
        name = (contact.name or "").strip() or "there"
        mailer.send_email(
            to=contact.email,
            subject=prefs["auto_reply_subject"].replace("{name}", name),
            text=prefs["auto_reply_message"].replace("{name}", name),
            idempotency_key=f"contact-auto-reply-{contact.id}",
        )


def get_contact(db: Session, contact_id: int) -> ContactSubmission | None:
    return db.get(ContactSubmission, contact_id)


def update_status(db: Session, contact: ContactSubmission, status: ContactStatus) -> ContactSubmission:
    contact.status = status
    db.commit()
    db.refresh(contact)
    return contact


def delete_contact(db: Session, contact: ContactSubmission) -> None:
    db.delete(contact)
    db.commit()


def _as_utc(value: datetime) -> datetime:
    # SQLite returns naive datetimes; they are stored in UTC.
    return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value


def contact_stats(db: Session) -> DashboardStats:
    """Counts for the admin dashboard, all computed from the database."""
    tz = get_timezone()
    now = datetime.now(timezone.utc)
    created = ContactSubmission.created_at

    def count_in(period: Period):
        start, end = period_range(period, tz, now)
        condition = created >= start if end is None else (created >= start) & (created < end)
        return func.count().filter(condition)

    row = db.execute(
        select(
            func.count().label("total"),
            count_in(Period.today).label("today"),
            count_in(Period.yesterday).label("yesterday"),
            count_in(Period.week).label("this_week"),
            count_in(Period.month).label("this_month"),
            count_in(Period.last_month).label("last_month"),
            count_in(Period.last_7_days).label("last_7_days"),
            count_in(Period.last_30_days).label("last_30_days"),
            func.count(distinct(func.lower(ContactSubmission.email))).label("unique_senders"),
            func.max(created).label("latest"),
        )
    ).one()

    status_counts = dict(
        db.execute(select(ContactSubmission.status, func.count()).group_by(ContactSubmission.status)).all()
    )
    source_rows = db.execute(
        select(ContactSubmission.source, func.count().label("n"))
        .group_by(ContactSubmission.source)
        .order_by(func.count().desc(), ContactSubmission.source)
    ).all()

    # Per-day counts for the chart, bucketed by local date.
    today = start_of_today(tz, now)
    first_day = (today - timedelta(days=DAILY_CHART_DAYS - 1)).date()
    chart_start = datetime(first_day.year, first_day.month, first_day.day, tzinfo=tz).astimezone(timezone.utc)
    per_day: dict = {}
    for (value,) in db.execute(select(created).where(created >= chart_start)):
        day = _as_utc(value).astimezone(tz).date()
        per_day[day] = per_day.get(day, 0) + 1
    daily = [
        DayCount(date=day, count=per_day.get(day, 0))
        for day in (first_day + timedelta(days=i) for i in range(DAILY_CHART_DAYS))
    ]

    return DashboardStats(
        timezone=str(tz),
        generated_at=now,
        latest_submission_at=_as_utc(row.latest) if row.latest else None,
        totals=ContactTotals(
            total=row.total,
            today=row.today,
            yesterday=row.yesterday,
            this_week=row.this_week,
            this_month=row.this_month,
            last_month=row.last_month,
            last_7_days=row.last_7_days,
            last_30_days=row.last_30_days,
            unique_senders=row.unique_senders,
        ),
        by_status=[StatusCount(status=s, count=status_counts.get(s, 0)) for s in ContactStatus],
        by_source=[SourceCount(source=source, count=n) for source, n in source_rows],
        daily=daily,
    )
