"""Website content: settings documents, ordered collections and uploaded images."""

import secrets

from fastapi import HTTPException, status
from pydantic import ValidationError
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.models.content import ContentItem, MediaAsset, SiteSetting
from app.schemas.content import COLLECTIONS, SETTINGS

MAX_IMAGE_BYTES = 4 * 1024 * 1024
# Signature bytes → (content type, extension). SVG is not accepted: it can carry scripts.
IMAGE_SIGNATURES = (
    (b"\x89PNG\r\n\x1a\n", "image/png"),
    (b"\xff\xd8\xff", "image/jpeg"),
    (b"GIF87a", "image/gif"),
    (b"GIF89a", "image/gif"),
)


def _new_id(prefix: str) -> str:
    return prefix + secrets.token_hex(8)


def _validation_error(exc: ValidationError) -> HTTPException:
    first = exc.errors()[0]
    where = ".".join(str(p) for p in first.get("loc", ()))
    message = first.get("msg", "Invalid value").replace("Value error, ", "")
    return HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, f"{where}: {message}" if where else message)


# ---- Settings ---------------------------------------------------------------------

def setting_schema(key: str):
    schema = SETTINGS.get(key)
    if schema is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Unknown setting.")
    return schema


def get_setting(db: Session, key: str) -> SiteSetting | None:
    setting_schema(key)
    return db.get(SiteSetting, key)


def put_setting(db: Session, key: str, value: dict) -> SiteSetting:
    schema = setting_schema(key)
    try:
        clean = schema.model_validate(value).model_dump(mode="json")
    except ValidationError as exc:
        raise _validation_error(exc) from exc
    row = db.get(SiteSetting, key)
    if row is None:
        row = SiteSetting(key=key, value=clean)
        db.add(row)
    else:
        row.value = clean
    db.commit()
    db.refresh(row)
    return row


def reset_setting(db: Session, key: str) -> None:
    setting_schema(key)
    db.execute(delete(SiteSetting).where(SiteSetting.key == key))
    db.commit()


# ---- Collections ------------------------------------------------------------------

def collection_schema(collection: str):
    schema = COLLECTIONS.get(collection)
    if schema is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Unknown collection.")
    return schema


def _clean(collection: str, data: dict) -> dict:
    try:
        return collection_schema(collection).model_validate(data).model_dump(mode="json")
    except ValidationError as exc:
        raise _validation_error(exc) from exc


def list_items(db: Session, collection: str, *, published_only: bool = False) -> list[ContentItem]:
    collection_schema(collection)
    query = select(ContentItem).where(ContentItem.collection == collection)
    if published_only:
        query = query.where(ContentItem.published.is_(True))
    return list(db.scalars(query.order_by(ContentItem.position, ContentItem.created_at)))


def get_item(db: Session, collection: str, item_id: str) -> ContentItem:
    item = db.get(ContentItem, item_id)
    if item is None or item.collection != collection:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Item not found.")
    return item


def _check_unique_slug(db: Session, collection: str, data: dict, exclude_id: str | None = None) -> None:
    if collection != "blog":
        return
    for item in list_items(db, collection):
        if item.id != exclude_id and item.data.get("slug") == data["slug"]:
            raise HTTPException(status.HTTP_409_CONFLICT, "Another post already uses this web address (slug).")


def create_item(db: Session, collection: str, data: dict, published: bool = True, *, commit: bool = True) -> ContentItem:
    clean = _clean(collection, data)
    _check_unique_slug(db, collection, clean)
    last = db.scalar(select(func.max(ContentItem.position)).where(ContentItem.collection == collection))
    item = ContentItem(
        id=_new_id("c_"), collection=collection, position=(last or 0) + 1, published=published, data=clean
    )
    db.add(item)
    if commit:
        db.commit()
        db.refresh(item)
    else:
        db.flush()
    return item


def update_item(db: Session, item: ContentItem, data: dict, published: bool) -> ContentItem:
    clean = _clean(item.collection, data)
    _check_unique_slug(db, item.collection, clean, exclude_id=item.id)
    item.data = clean
    item.published = published
    db.commit()
    db.refresh(item)
    return item


def delete_item(db: Session, item: ContentItem) -> None:
    db.delete(item)
    db.commit()


def import_items(db: Session, collection: str, items: list[tuple[dict, bool]]) -> list[ContentItem]:
    """Copy the website's built-in entries into an empty collection, in one transaction."""
    if list_items(db, collection):
        raise HTTPException(status.HTTP_409_CONFLICT, "This section already has entries.")
    created = [create_item(db, collection, data, published, commit=False) for data, published in items]
    db.commit()
    return created


def reorder_items(db: Session, collection: str, ids: list[str]) -> list[ContentItem]:
    items = {item.id: item for item in list_items(db, collection)}
    if set(ids) != set(items) or len(ids) != len(items):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "The list changed meanwhile. Reload and try again.")
    for position, item_id in enumerate(ids, start=1):
        items[item_id].position = position
    db.commit()
    return list_items(db, collection)


# ---- Media ------------------------------------------------------------------------

def detect_image_type(data: bytes) -> str | None:
    for signature, content_type in IMAGE_SIGNATURES:
        if data.startswith(signature):
            return content_type
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    if data[4:12] in (b"ftypavif", b"ftypavis"):
        return "image/avif"
    return None


def create_media(db: Session, filename: str, data: bytes, alt: str = "") -> MediaAsset:
    if not data:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "The file is empty.")
    if len(data) > MAX_IMAGE_BYTES:
        raise HTTPException(status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, "Images must be 4 MB or smaller.")
    content_type = detect_image_type(data)
    if content_type is None:
        raise HTTPException(
            status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, "Upload a JPG, PNG, WebP, AVIF or GIF image."
        )
    safe_name = "".join(c for c in filename if c.isalnum() or c in "._- ")[:160] or "image"
    asset = MediaAsset(
        id=_new_id("m_"), filename=safe_name, content_type=content_type, size=len(data), alt=alt[:300], data=data
    )
    db.add(asset)
    db.commit()
    db.refresh(asset)
    return asset


def list_media(db: Session, *, limit: int, offset: int) -> tuple[list[MediaAsset], int]:
    total = db.scalar(select(func.count()).select_from(MediaAsset)) or 0
    rows = db.scalars(
        select(MediaAsset).order_by(MediaAsset.created_at.desc()).limit(limit).offset(offset)
    )
    return list(rows), total


def get_media(db: Session, media_id: str) -> MediaAsset:
    asset = db.get(MediaAsset, media_id)
    if asset is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Image not found.")
    return asset


def media_in_use(db: Session, media_id: str) -> list[str]:
    """Where an image is used, so it is not deleted from under the website."""
    path = f"/media/{media_id}"
    places: list[str] = []
    for row in db.scalars(select(SiteSetting)):
        if path in str(row.value):
            places.append(f"settings: {row.key}")
    for item in db.scalars(select(ContentItem)):
        if path in str(item.data):
            places.append(f"{item.collection}: {item.data.get('title') or item.data.get('name') or item.id}")
    return places


# ---- Reels: likes and views ---------------------------------------------------------

def reel_stats(db: Session) -> dict[str, dict[str, int]]:
    from app.models.content import ReelStat

    return {r.item_id: {"likes": r.likes, "views": r.views} for r in db.query(ReelStat).all()}


def bump_reel(db: Session, item_id: str, *, likes: int = 0, views: int = 0) -> dict[str, int]:
    """Add to a published reel's counters (likes may go down by one, never below 0)."""
    from sqlalchemy import update

    from app.models.content import ReelStat

    item = db.get(ContentItem, item_id)
    if item is None or item.collection != "reels" or not item.published:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Reel not found.")
    if db.get(ReelStat, item_id) is None:
        db.add(ReelStat(item_id=item_id, likes=0, views=0))
        db.flush()
    db.execute(
        update(ReelStat)
        .where(ReelStat.item_id == item_id)
        .values(likes=func.greatest(ReelStat.likes + likes, 0), views=ReelStat.views + views)
    )
    db.commit()
    row = db.get(ReelStat, item_id)
    db.refresh(row)
    return {"likes": row.likes, "views": row.views}
