from fastapi import APIRouter

from app.api.v1.endpoints import admin, admin_content, careers, contacts, content, cron, health

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(contacts.router)
api_router.include_router(admin.router)
api_router.include_router(admin_content.router)
api_router.include_router(content.router)

api_router.include_router(careers.router)
api_router.include_router(cron.router)
