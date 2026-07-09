from fastapi import APIRouter, Depends
from app.features.users.models import User
from app.features.users.dependencies import get_current_user
from app.features.auth.schemas import UserOut

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("/me", response_model=UserOut)
async def get_me(current_user: User = Depends(get_current_user)):
    """Return the currently authenticated user's profile."""
    return current_user
