from datetime import datetime
from fastapi import APIRouter, HTTPException, Depends, Query
from core.auth import get_current_user
from core.supabase_client import get_admin_client
from models.driver import LocationUpdate, NearbyDriversRequest
from algorithms.fare_calculator import calculate_fare
from algorithms.eta_estimator import haversine

router = APIRouter(prefix="/driver", tags=["driver"])


def _require_driver(current_user: dict) -> dict:
    if current_user.get("role") not in ("driver", "admin"):
        raise HTTPException(status_code=403, detail="Driver access required")
    return current_user


@router.post("/go-online")
def go_online(current_user: dict = Depends(get_current_user)):
    _require_driver(current_user)
    admin = get_admin_client()
    admin.table("drivers").upsert({"id": current_user["id"], "is_online": True}).execute()
    return {"message": "You are now online"}


@router.post("/go-offline")
def go_offline(current_user: dict = Depends(get_current_user)):
    _require_driver(current_user)
    admin = get_admin_client()
    admin.table("drivers").update({"is_online": False}).eq("id", current_user["id"]).execute()
    return {"message": "You are now offline"}


@router.patch("/location")
def update_location(body: LocationUpdate, current_user: dict = Depends(get_current_user)):
    _require_driver(current_user)
    admin = get_admin_client()
    admin.table("drivers").update({
        "current_lat": body.lat,
        "current_lng": body.lng,
        "bearing": body.bearing,
    }).eq("id", current_user["id"]).execute()
    return {"message": "Location updated"}


@router.get("/nearby")
def get_nearby_drivers(
    lat: float = Query(...),
    lng: float = Query(...),
    radius_km: float = Query(5.0),
    current_user: dict = Depends(get_current_user),
):
    admin = get_admin_client()
    all_drivers = admin.table("drivers").select("*").eq("is_online", True).execute()
    nearby = []
    for d in (all_drivers.data or []):
        if d.get("current_lat") and d.get("current_lng"):
            dist = haversine(lat, lng, d["current_lat"], d["current_lng"])
            if dist <= radius_km:
                nearby.append({**d, "distance_km": round(dist, 2)})
    nearby.sort(key=lambda x: x["distance_km"])
    return nearby


@router.get("/requests")
def get_driver_requests(current_user: dict = Depends(get_current_user)):
    _require_driver(current_user)
    admin = get_admin_client()
    result = admin.table("rides").select("*").eq("status", "searching").execute()
    return result.data or []


@router.post("/requests/{ride_id}/accept")
def accept_request(ride_id: str, current_user: dict = Depends(get_current_user)):
    _require_driver(current_user)
    admin = get_admin_client()
    ride = admin.table("rides").select("*").eq("id", ride_id).single().execute()
    if not ride.data:
        raise HTTPException(status_code=404, detail="Ride not found")
    if ride.data["status"] != "searching":
        raise HTTPException(status_code=400, detail="Ride is no longer available")
    admin.table("rides").update({
        "status": "driver_assigned",
        "driver_id": current_user["id"],
    }).eq("id", ride_id).execute()
    return {"message": "Ride accepted"}


@router.post("/requests/{ride_id}/decline")
def decline_request(ride_id: str, current_user: dict = Depends(get_current_user)):
    _require_driver(current_user)
    return {"message": "Ride declined"}


@router.post("/rides/{ride_id}/arrive")
def arrive_at_pickup(ride_id: str, current_user: dict = Depends(get_current_user)):
    _require_driver(current_user)
    admin = get_admin_client()
    _assert_driver_ride(admin, ride_id, current_user["id"], "driver_assigned")
    admin.table("rides").update({"status": "en_route"}).eq("id", ride_id).execute()
    return {"message": "Arrived at pickup"}


@router.post("/rides/{ride_id}/start")
def start_ride(ride_id: str, current_user: dict = Depends(get_current_user)):
    _require_driver(current_user)
    admin = get_admin_client()
    _assert_driver_ride(admin, ride_id, current_user["id"], "en_route")
    admin.table("rides").update({
        "status": "in_progress",
        "started_at": datetime.utcnow().isoformat(),
    }).eq("id", ride_id).execute()
    return {"message": "Ride started"}


@router.post("/rides/{ride_id}/complete")
def complete_ride(ride_id: str, current_user: dict = Depends(get_current_user)):
    _require_driver(current_user)
    admin = get_admin_client()
    ride = _assert_driver_ride(admin, ride_id, current_user["id"], "in_progress")

    fare = calculate_fare(
        ride.get("distance_km", 5.0),
        ride.get("duration_min", 15.0),
        ride.get("ride_type", "solo"),
    )
    admin.table("rides").update({
        "status": "completed",
        "fare": fare["passenger_fare"],
        "completed_at": datetime.utcnow().isoformat(),
    }).eq("id", ride_id).execute()

    admin.table("driver_earnings").insert({
        "driver_id": current_user["id"],
        "ride_id": ride_id,
        "amount": fare["driver_earnings"],
        "platform_fee": fare["platform_fee"],
    }).execute()

    return {"message": "Ride completed", "fare": fare}


@router.get("/active-ride")
def get_active_ride(current_user: dict = Depends(get_current_user)):
    _require_driver(current_user)
    admin = get_admin_client()
    result = admin.table("rides").select("*").eq("driver_id", current_user["id"]).in_(
        "status", ["driver_assigned", "en_route", "in_progress"]
    ).order("created_at", desc=True).limit(1).execute()
    return result.data[0] if result.data else None


@router.get("/history")
def driver_history(
    page: int = 1,
    limit: int = 20,
    current_user: dict = Depends(get_current_user),
):
    _require_driver(current_user)
    admin = get_admin_client()
    offset = (page - 1) * limit
    result = admin.table("rides").select("*").eq("driver_id", current_user["id"]).eq(
        "status", "completed"
    ).order("completed_at", desc=True).range(offset, offset + limit - 1).execute()
    return {"rides": result.data or [], "page": page, "limit": limit}


@router.get("/earnings")
def get_earnings(current_user: dict = Depends(get_current_user)):
    _require_driver(current_user)
    admin = get_admin_client()
    result = admin.table("driver_earnings").select("amount,created_at").eq(
        "driver_id", current_user["id"]
    ).execute()
    rows = result.data or []
    from datetime import datetime, timedelta
    now = datetime.utcnow()
    today = now.date()
    week_ago = now - timedelta(days=7)
    month_ago = now - timedelta(days=30)

    def total(rows, since):
        return round(sum(
            r["amount"] for r in rows
            if datetime.fromisoformat(r["created_at"].replace("Z", "")) >= since
        ), 2)

    return {
        "today": total(rows, datetime.combine(today, datetime.min.time())),
        "week": total(rows, week_ago),
        "month": total(rows, month_ago),
        "all_time": round(sum(r["amount"] for r in rows), 2),
    }


@router.get("/earnings/daily")
def get_daily_earnings(current_user: dict = Depends(get_current_user)):
    _require_driver(current_user)
    admin = get_admin_client()
    from datetime import datetime, timedelta
    since = (datetime.utcnow() - timedelta(days=30)).isoformat()
    result = admin.table("driver_earnings").select("amount,created_at").eq(
        "driver_id", current_user["id"]
    ).gte("created_at", since).execute()

    daily: dict = {}
    for r in (result.data or []):
        day = r["created_at"][:10]
        daily[day] = round(daily.get(day, 0) + r["amount"], 2)

    return [{"date": d, "amount": a} for d, a in sorted(daily.items())]


def _assert_driver_ride(admin, ride_id: str, driver_id: str, expected_status: str) -> dict:
    ride = admin.table("rides").select("*").eq("id", ride_id).single().execute()
    if not ride.data:
        raise HTTPException(status_code=404, detail="Ride not found")
    if ride.data.get("driver_id") != driver_id:
        raise HTTPException(status_code=403, detail="Not your ride")
    if ride.data["status"] != expected_status:
        raise HTTPException(status_code=400, detail=f"Ride must be in '{expected_status}' status")
    return ride.data
