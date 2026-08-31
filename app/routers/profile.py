from fastapi import APIRouter

from app.models.birth_profile import BirthProfile
from app.services.reading_service import compute_reading


router = APIRouter(prefix="/api/v1/profile", tags=["profile"])


@router.post("/compute")
async def compute_profile(profile: BirthProfile):
    return compute_reading(profile)
