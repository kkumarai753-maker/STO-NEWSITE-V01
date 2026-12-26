"""Website content the Next.js server reads (published entries only) and uploaded
images. Every route needs the X-API-Key header; the website proxies images."""

from typing import Literal

from fastapi import APIRouter, Depends, Response
from pydantic import BaseModel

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


class ReelLike(BaseModel):
    delta: Literal[1, -1] = 1


@router.get("/content/reels/stats")
def read_reel_stats(db: DbSession) -> dict[str, dict[str, int]]:
    return content_service.reel_stats(db)


@router.post("/content/reels/{item_id}/like")
def like_reel(item_id: str, body: ReelLike, db: DbSession) -> dict[str, int]:
    return content_service.bump_reel(db, item_id, likes=body.delta)


@router.post("/content/reels/{item_id}/view")
def view_reel(item_id: str, db: DbSession) -> dict[str, int]:
    return content_service.bump_reel(db, item_id, views=1)
