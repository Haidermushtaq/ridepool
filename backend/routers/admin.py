from fastapi import APIRouter, HTTPException, Depends
from core.auth import get_admin_user
from core.supabase_client import get_admin_client
from models.promo import PromoCreate

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/stats")
def get_stats(current_user: dict = Depends(get_admin_user)):
    admin = get_admin_client()
    rides = admin.table("rides").select("id,status,fare").execute()
    profiles = admin.table("profiles").select("id,role").execute()
    drivers = admin.table("drivers").select("id,is_online").execute()

    rides_data = rides.data or []
    profiles_data = profiles.data or []
    drivers_data = drivers.data or []

    return {
        "total_rides": len(rides_data),
        "completed_rides": sum(1 for r in rides_data if r["status"] == "completed"),
        "active_rides": sum(1 for r in rides_data if r["status"] in ("in_progress", "en_route")),
        "total_users": len(profiles_data),
        "total_drivers": sum(1 for p in profiles_data if p["role"] == "driver"),
        "online_drivers": sum(1 for d in drivers_data if d["is_online"]),
        "total_revenue": round(sum(r.get("fare", 0) or 0 for r in rides_data if r["status"] == "completed"), 2),
    }


@router.get("/rides")
def get_all_rides(
    page: int = 1,
    limit: int = 50,
    status: str = None,
    current_user: dict = Depends(get_admin_user),
):
    admin = get_admin_client()
    q = admin.table("rides").select("*")
    if status:
        q = q.eq("status", status)
    offset = (page - 1) * limit
    result = q.order("created_at", desc=True).range(offset, offset + limit - 1).execute()
    return {"rides": result.data or [], "page": page, "limit": limit}


@router.get("/drivers")
def get_all_drivers(current_user: dict = Depends(get_admin_user)):
    admin = get_admin_client()
    profiles = admin.table("profiles").select("*").eq("role", "driver").execute()
    drivers = admin.table("drivers").select("*").execute()
    driver_map = {d["id"]: d for d in (drivers.data or [])}
    result = [
        {**p, "driver_info": driver_map.get(p["id"])}
        for p in (profiles.data or [])
    ]
    return result


@router.post("/drivers/{driver_id}/verify")
def verify_driver(driver_id: str, current_user: dict = Depends(get_admin_user)):
    admin = get_admin_client()
    admin.table("profiles").update({"verified": True}).eq("id", driver_id).execute()
    admin.table("drivers").upsert({"id": driver_id, "verified": True}).execute()
    return {"message": "Driver verified"}


@router.get("/analytics/revenue")
def revenue_analytics(current_user: dict = Depends(get_admin_user)):
    admin = get_admin_client()
    result = admin.table("rides").select("fare,created_at").eq("status", "completed").execute()
    daily: dict = {}
    for r in (result.data or []):
        day = r["created_at"][:10]
        daily[day] = round(daily.get(day, 0) + (r.get("fare") or 0), 2)
    return [{"date": d, "revenue": a} for d, a in sorted(daily.items())]


@router.get("/analytics/heatmap")
def heatmap(current_user: dict = Depends(get_admin_user)):
    admin = get_admin_client()
    result = admin.table("rides").select("pickup_lat,pickup_lng,dropoff_lat,dropoff_lng").execute()
    return [
        {"lat": r["pickup_lat"], "lng": r["pickup_lng"], "type": "pickup"}
        for r in (result.data or [])
    ] + [
        {"lat": r["dropoff_lat"], "lng": r["dropoff_lng"], "type": "dropoff"}
        for r in (result.data or [])
    ]


@router.get("/users")
def get_all_users(
    page: int = 1,
    limit: int = 50,
    current_user: dict = Depends(get_admin_user),
):
    admin = get_admin_client()
    offset = (page - 1) * limit
    result = admin.table("profiles").select("*").order("created_at", desc=True).range(
        offset, offset + limit - 1
    ).execute()
    return {"users": result.data or [], "page": page, "limit": limit}


@router.post("/promo")
def create_promo(body: PromoCreate, current_user: dict = Depends(get_admin_user)):
    admin = get_admin_client()
    result = admin.table("promo_codes").insert({
        "code": body.code.upper(),
        "discount_percent": body.discount_percent,
        "max_uses": body.max_uses,
        "uses": 0,
        "expires_at": body.expires_at,
        "ride_type": body.ride_type,
    }).execute()
    return result.data[0] if result.data else {}
