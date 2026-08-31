from fastapi import APIRouter

from app.services.knowledge import load_sources


router = APIRouter(prefix="/api/v1", tags=["sources"])


@router.get("/sources")
async def get_sources():
    return {"sources": load_sources()}
