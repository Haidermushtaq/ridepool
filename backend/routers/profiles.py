from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional
from core.auth import get_current_user
from core.supabase_client import get_admin_client

router = APIRouter(prefix="/profiles", tags=["profiles"])


class ProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    avatar_url: Optional[str] = None


class SavedPlaceCreate(BaseModel):
    label: str
    address: str
    lat: float
    lng: float


@router.get("/{user_id}")
def get_profile(user_id: str, current_user: dict = Depends(get_current_user)):
    admin = get_admin_client()
    result = admin.table("profiles").select("*").eq("id", user_id).single().execute()
    if not result.data:
        raise HTTPException(status_code=404, detail="Profile not found")
    return result.data


@router.patch("/{user_id}")
def update_profile(user_id: str, body: ProfileUpdate, current_user: dict = Depends(get_current_user)):
    if current_user["id"] != user_id:
        raise HTTPException(status_code=403, detail="Cannot edit another user's profile")
    admin = get_admin_client()
    updates = {k: v for k, v in body.model_dump().items() if v is not None}
    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")
    result = admin.table("profiles").update(updates).eq("id", user_id).execute()
    return result.data[0] if result.data else {}


@router.get("/{user_id}/stats")
def get_profile_stats(user_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["id"] != user_id and current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Cannot view another user's stats")
    admin = get_admin_client()
    rides = admin.table("rides").select("id,status,fare,created_at").eq("passenger_id", user_id).execute()
    completed = [r for r in (rides.data or []) if r["status"] == "completed"]
    total_spent = sum(r.get("fare", 0) for r in completed)
    return {
        "total_rides": len(completed),
        "total_spent": round(total_spent, 2),
        "cancelled": sum(1 for r in (rides.data or []) if r["status"] == "cancelled"),
    }


@router.get("/saved-places")
def get_saved_places(current_user: dict = Depends(get_current_user)):
    admin = get_admin_client()
    result = admin.table("saved_places").select("*").eq("user_id", current_user["id"]).execute()
    return result.data or []


@router.post("/saved-places", status_code=201)
def add_saved_place(body: SavedPlaceCreate, current_user: dict = Depends(get_current_user)):
    admin = get_admin_client()
    result = admin.table("saved_places").insert({
        "user_id": current_user["id"],
        **body.model_dump(),
    }).execute()
    return result.data[0] if result.data else {}


@router.delete("/saved-places/{place_id}")
def delete_saved_place(place_id: str, current_user: dict = Depends(get_current_user)):
    admin = get_admin_client()
    place = admin.table("saved_places").select("id,user_id").eq("id", place_id).single().execute()
    if not place.data:
        raise HTTPException(status_code=404, detail="Saved place not found")
    if place.data["user_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not your saved place")
    admin.table("saved_places").delete().eq("id", place_id).execute()
    return {"message": "Deleted"}
