from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from core.auth import get_current_user
from core.supabase_client import get_admin_client

router = APIRouter(prefix="/notifications", tags=["notifications"])


class PushTokenRequest(BaseModel):
    token: str
    platform: str = "web"  # web | ios | android


@router.get("/")
def get_notifications(current_user: dict = Depends(get_current_user)):
    admin = get_admin_client()
    result = admin.table("notifications").select("*").eq("user_id", current_user["id"]).order(
        "created_at", desc=True
    ).limit(50).execute()
    return result.data or []


@router.patch("/{notification_id}/read")
def mark_read(notification_id: str, current_user: dict = Depends(get_current_user)):
    admin = get_admin_client()
    notif = admin.table("notifications").select("id,user_id").eq("id", notification_id).single().execute()
    if not notif.data:
        raise HTTPException(status_code=404, detail="Notification not found")
    if notif.data["user_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not your notification")
    admin.table("notifications").update({"read": True}).eq("id", notification_id).execute()
    return {"message": "Marked as read"}


@router.patch("/read-all")
def mark_all_read(current_user: dict = Depends(get_current_user)):
    admin = get_admin_client()
    admin.table("notifications").update({"read": True}).eq(
        "user_id", current_user["id"]
    ).eq("read", False).execute()
    return {"message": "All notifications marked as read"}


@router.post("/token")
def save_push_token(body: PushTokenRequest, current_user: dict = Depends(get_current_user)):
    admin = get_admin_client()
    admin.table("push_tokens").upsert({
        "user_id": current_user["id"],
        "token": body.token,
        "platform": body.platform,
    }).execute()
    return {"message": "Push token saved"}
