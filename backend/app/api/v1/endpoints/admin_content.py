"""Admin endpoints for website content: settings, collections and the media library.

Same protection as the rest of /admin: the X-API-Key header plus an admin session.
"""

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Response, UploadFile, status

from app.api.deps import CurrentAdminSession, DbSession
from app.core.security import require_api_key
from app.schemas.content import (
    EmailStatus,
    ItemImport,
    ItemRead,
    ItemWrite,
    MediaRead,
    MediaUpdate,
    ReorderRequest,
    SettingRead,
)
from app.core.config import settings
from app.services import content_service, mailer

router = APIRouter(prefix="/admin", tags=["admin-content"], dependencies=[Depends(require_api_key)])


# ---- Settings ---------------------------------------------------------------------

@router.get("/settings/{key}", response_model=SettingRead)
def get_setting(key: str, _: CurrentAdminSession, db: DbSession):
    row = content_service.get_setting(db, key)
    return SettingRead(key=key, value=row.value if row else None, updated_at=row.updated_at if row else None)


@router.post("/settings/{key}", response_model=SettingRead)
def put_setting(key: str, value: dict, _: CurrentAdminSession, db: DbSession):
    row = content_service.put_setting(db, key, value)
    return SettingRead(key=key, value=row.value, updated_at=row.updated_at)


@router.post("/settings/{key}/reset", status_code=status.HTTP_204_NO_CONTENT)
def reset_setting(key: str, _: CurrentAdminSession, db: DbSession):
    content_service.reset_setting(db, key)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/email-status", response_model=EmailStatus)
def email_status(_: CurrentAdminSession):
    return EmailStatus(configured=mailer.is_configured(), sender=settings.notify_from)


# ---- Collections ------------------------------------------------------------------

@router.get("/collections/{collection}", response_model=list[ItemRead])
def list_items(collection: str, _: CurrentAdminSession, db: DbSession):
    return content_service.list_items(db, collection)


@router.post("/collections/{collection}", response_model=ItemRead, status_code=status.HTTP_201_CREATED)
def create_item(collection: str, payload: ItemWrite, _: CurrentAdminSession, db: DbSession):
    return content_service.create_item(db, collection, payload.data, payload.published)


@router.post("/collections/{collection}/import", response_model=list[ItemRead], status_code=status.HTTP_201_CREATED)
def import_items(collection: str, payload: ItemImport, _: CurrentAdminSession, db: DbSession):
    return content_service.import_items(db, collection, [(i.data, i.published) for i in payload.items])


@router.post("/collections/{collection}/reorder", response_model=list[ItemRead])
def reorder_items(collection: str, payload: ReorderRequest, _: CurrentAdminSession, db: DbSession):
    return content_service.reorder_items(db, collection, payload.ids)


@router.get("/collections/{collection}/{item_id}", response_model=ItemRead)
def get_item(collection: str, item_id: str, _: CurrentAdminSession, db: DbSession):
    return content_service.get_item(db, collection, item_id)


@router.post("/collections/{collection}/{item_id}", response_model=ItemRead)
def update_item(collection: str, item_id: str, payload: ItemWrite, _: CurrentAdminSession, db: DbSession):
    item = content_service.get_item(db, collection, item_id)
    return content_service.update_item(db, item, payload.data, payload.published)


@router.post("/collections/{collection}/{item_id}/delete", status_code=status.HTTP_204_NO_CONTENT)
def delete_item(collection: str, item_id: str, _: CurrentAdminSession, db: DbSession):
    content_service.delete_item(db, content_service.get_item(db, collection, item_id))
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# ---- Media library ----------------------------------------------------------------

def _media_view(asset) -> MediaRead:
    view = MediaRead.model_validate(asset)
    view.url = f"/media/{asset.id}"
    return view


@router.get("/media")
def list_media(
    _: CurrentAdminSession,
    db: DbSession,
    limit: int = Query(48, ge=1, le=200),
    offset: int = Query(0, ge=0),
):
    rows, total = content_service.list_media(db, limit=limit, offset=offset)
    return {"items": [_media_view(r) for r in rows], "total": total, "limit": limit, "offset": offset}


@router.post("/media", response_model=MediaRead, status_code=status.HTTP_201_CREATED)
async def upload_media(
    _: CurrentAdminSession,
    db: DbSession,
    file: UploadFile = File(...),
    alt: str = Form(""),
):
    data = await file.read(content_service.MAX_IMAGE_BYTES + 1)
    return _media_view(content_service.create_media(db, file.filename or "image", data, alt.strip()))


@router.post("/media/{media_id}", response_model=MediaRead)
def update_media(media_id: str, payload: MediaUpdate, _: CurrentAdminSession, db: DbSession):
    asset = content_service.get_media(db, media_id)
    asset.alt = payload.alt
    db.commit()
    db.refresh(asset)
    return _media_view(asset)


@router.post("/media/{media_id}/delete", status_code=status.HTTP_204_NO_CONTENT)
def delete_media(media_id: str, _: CurrentAdminSession, db: DbSession, force: bool = Query(False)):
    asset = content_service.get_media(db, media_id)
    places = content_service.media_in_use(db, media_id)
    if places and not force:
        raise HTTPException(
            status.HTTP_409_CONFLICT, "This image is still used on the website: " + "; ".join(places[:5])
        )
    db.delete(asset)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
