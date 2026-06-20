from fastapi import APIRouter, HTTPException, Depends
from core.auth import get_current_user
from core.supabase_client import get_admin_client
from models.ratings import RatingCreate

router = APIRouter(prefix="/ratings", tags=["ratings"])


@router.post("/", status_code=201)
def create_rating(body: RatingCreate, current_user: dict = Depends(get_current_user)):
    if not (1 <= body.rating <= 5):
        raise HTTPException(status_code=400, detail="Rating must be between 1 and 5")
    admin = get_admin_client()

    admin.table("ratings").insert({
        "ride_id": body.ride_id,
        "rater_id": current_user["id"],
        "ratee_id": body.ratee_id,
        "rating": body.rating,
        "comment": body.comment,
    }).execute()

    all_ratings = admin.table("ratings").select("rating").eq("ratee_id", body.ratee_id).execute()
    if all_ratings.data:
        avg = sum(r["rating"] for r in all_ratings.data) / len(all_ratings.data)
        admin.table("profiles").update({"rating": round(avg, 2)}).eq("id", body.ratee_id).execute()

    return {"message": "Rating submitted"}


@router.get("/{user_id}")
def get_ratings(user_id: str, current_user: dict = Depends(get_current_user)):
    admin = get_admin_client()
    result = admin.table("ratings").select("*").eq("ratee_id", user_id).order(
        "created_at", desc=True
    ).execute()
    rows = result.data or []
    avg = round(sum(r["rating"] for r in rows) / len(rows), 2) if rows else 0.0
    return {"ratings": rows, "average": avg, "count": len(rows)}
