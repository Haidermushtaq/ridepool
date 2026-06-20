from fastapi import APIRouter, HTTPException, Depends
from core.auth import get_current_user
from core.supabase_client import get_admin_client
from models.safety import SOSCreate, SafetyContactCreate

router = APIRouter(prefix="/safety", tags=["safety"])


@router.post("/sos", status_code=201)
def trigger_sos(body: SOSCreate, current_user: dict = Depends(get_current_user)):
    admin = get_admin_client()
    result = admin.table("sos_alerts").insert({
        "user_id": current_user["id"],
        "ride_id": body.ride_id,
        "lat": body.lat,
        "lng": body.lng,
        "message": body.message,
        "status": "active",
    }).execute()
    return result.data[0] if result.data else {"message": "SOS triggered"}


@router.get("/contacts")
def get_contacts(current_user: dict = Depends(get_current_user)):
    admin = get_admin_client()
    result = admin.table("safety_contacts").select("*").eq("user_id", current_user["id"]).execute()
    return result.data or []


@router.post("/contacts", status_code=201)
def add_contact(body: SafetyContactCreate, current_user: dict = Depends(get_current_user)):
    admin = get_admin_client()
    result = admin.table("safety_contacts").insert({
        "user_id": current_user["id"],
        "name": body.name,
        "phone": body.phone,
        "relationship": body.relationship,
    }).execute()
    return result.data[0] if result.data else {}
