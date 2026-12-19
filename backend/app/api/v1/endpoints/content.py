"""Website content the Next.js server reads (published entries only) and uploaded
images. Every route needs the X-API-Key header; the website proxies images."""

from fastapi import APIRouter, Depends, Response

from app.api.deps import DbSession
from app.core.security import require_api_key
from app.schemas.content import ItemRead, SettingRead
from app.services import content_service

router = APIRouter(tags=["content"], dependencies=[Depends(require_api_key)])


@router.get("/content/settings/{key}", response_model=SettingRead)
def read_setting(key: str, db: DbSession):
    row = content_service.get_setting(db, key)
    return SettingRead(key=key, value=row.value if row else None, updated_at=row.updated_at if row else None)


@router.get("/content/collections/{collection}", response_model=list[ItemRead])
def read_collection(collection: str, db: DbSession):
    return content_service.list_items(db, collection, published_only=True)


@router.get("/media/{media_id}")
def read_media(media_id: str, db: DbSession):
    asset = content_service.get_media(db, media_id)
    return Response(
        content=asset.data,
        media_type=asset.content_type,
        headers={
            # Ids are never reused, so a file never changes behind its URL.
            "Cache-Control": "public, max-age=31536000, immutable",
            "X-Content-Type-Options": "nosniff",
        },
    )
