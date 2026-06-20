from fastapi import APIRouter, HTTPException, Depends, Query
from typing import Optional
from datetime import datetime
from core.auth import get_current_user
from core.supabase_client import get_admin_client
from models.rides import RideRequest, FareEstimateRequest, RateRideRequest
from algorithms.greedy_match import greedy_match
from algorithms.fare_calculator import calculate_fare
from algorithms.eta_estimator import estimate_eta

router = APIRouter(prefix="/rides", tags=["rides"])


@router.post("/request", status_code=201)
def request_ride(body: RideRequest, current_user: dict = Depends(get_current_user)):
    admin = get_admin_client()
    eta = estimate_eta(body.pickup_lat, body.pickup_lng, body.dropoff_lat, body.dropoff_lng)

    ride = {
        "passenger_id": current_user["id"],
        "pickup_lat": body.pickup_lat,
        "pickup_lng": body.pickup_lng,
        "dropoff_lat": body.dropoff_lat,
        "dropoff_lng": body.dropoff_lng,
        "pickup_address": body.pickup_address,
        "dropoff_address": body.dropoff_address,
        "ride_type": body.ride_type,
        "status": "searching",
        "distance_km": eta["ride_distance_km"],
        "duration_min": eta["ride_duration_min"],
        "scheduled_at": body.scheduled_at.isoformat() if body.scheduled_at else None,
        "notes": body.notes,
    }
    result = admin.table("rides").insert(ride).execute()
    new_ride = result.data[0]

    match_info = None
    if body.ride_type == "pool":
        searching = admin.table("rides").select("*").eq("status", "searching").eq("ride_type", "pool").execute()
        all_pool = searching.data or []
        groups = greedy_match([
            {"id": r["id"], "pickup_lat": r["pickup_lat"], "pickup_lng": r["pickup_lng"],
             "dropoff_lat": r["dropoff_lat"], "dropoff_lng": r["dropoff_lng"]}
            for r in all_pool
        ])
        for g in groups:
            if new_ride["id"] in g["passenger_ids"] and g["size"] > 1:
                match_info = {"group_size": g["size"], "savings_percent": g["savings_percent"]}
                break

    return {"ride": new_ride, "eta": eta, "match_info": match_info}


@router.get("/active")
def get_active_ride(current_user: dict = Depends(get_current_user)):
    admin = get_admin_client()
    result = admin.table("rides").select("*").eq("passenger_id", current_user["id"]).in_(
        "status", ["searching", "matched", "driver_assigned", "en_route", "in_progress"]
    ).order("created_at", desc=True).limit(1).execute()
    if not result.data:
        return None
    return result.data[0]


@router.get("/history")
def ride_history(
    status: Optional[str] = Query(None),
    ride_type: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    current_user: dict = Depends(get_current_user),
):
    admin = get_admin_client()
    q = admin.table("rides").select("*").eq("passenger_id", current_user["id"])
    if status:
        q = q.eq("status", status)
    if ride_type:
        q = q.eq("ride_type", ride_type)
    offset = (page - 1) * limit
    result = q.order("created_at", desc=True).range(offset, offset + limit - 1).execute()
    return {"rides": result.data or [], "page": page, "limit": limit}


@router.get("/{ride_id}")
def get_ride(ride_id: str, current_user: dict = Depends(get_current_user)):
    admin = get_admin_client()
    result = admin.table("rides").select("*").eq("id", ride_id).single().execute()
    if not result.data:
        raise HTTPException(status_code=404, detail="Ride not found")
    if current_user["id"] not in (result.data.get("passenger_id"), result.data.get("driver_id")) \
            and current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Not your ride")
    return result.data


@router.delete("/{ride_id}/cancel")
def cancel_ride(ride_id: str, current_user: dict = Depends(get_current_user)):
    admin = get_admin_client()
    ride = admin.table("rides").select("id,passenger_id,status").eq("id", ride_id).single().execute()
    if not ride.data:
        raise HTTPException(status_code=404, detail="Ride not found")
    if ride.data["passenger_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not your ride")
    if ride.data["status"] in ("completed", "cancelled"):
        raise HTTPException(status_code=400, detail=f"Cannot cancel a {ride.data['status']} ride")
    admin.table("rides").update({"status": "cancelled"}).eq("id", ride_id).execute()
    return {"message": "Ride cancelled"}


@router.post("/{ride_id}/rate")
def rate_ride(ride_id: str, body: RateRideRequest, current_user: dict = Depends(get_current_user)):
    if not (1 <= body.rating <= 5):
        raise HTTPException(status_code=400, detail="Rating must be between 1 and 5")
    admin = get_admin_client()
    ride = admin.table("rides").select("*").eq("id", ride_id).single().execute()
    if not ride.data:
        raise HTTPException(status_code=404, detail="Ride not found")
    if ride.data["passenger_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not your ride")
    if ride.data["status"] != "completed":
        raise HTTPException(status_code=400, detail="Can only rate completed rides")

    admin.table("rides").update({"passenger_rating": body.rating}).eq("id", ride_id).execute()

    driver_id = ride.data.get("driver_id")
    if driver_id:
        admin.table("ratings").insert({
            "ride_id": ride_id,
            "rater_id": current_user["id"],
            "ratee_id": driver_id,
            "rating": body.rating,
            "comment": body.comment,
        }).execute()
        all_ratings = admin.table("ratings").select("rating").eq("ratee_id", driver_id).execute()
        if all_ratings.data:
            avg = sum(r["rating"] for r in all_ratings.data) / len(all_ratings.data)
            admin.table("profiles").update({"rating": round(avg, 2)}).eq("id", driver_id).execute()

    return {"message": "Rating submitted"}


@router.post("/fare-estimate")
def fare_estimate(body: FareEstimateRequest, current_user: dict = Depends(get_current_user)):
    eta = estimate_eta(body.pickup_lat, body.pickup_lng, body.dropoff_lat, body.dropoff_lng)
    fare = calculate_fare(eta["ride_distance_km"], eta["ride_duration_min"], body.ride_type, pool_size=body.pool_size)
    return {**eta, **fare}


@router.post("/schedule", status_code=201)
def schedule_ride(body: RideRequest, current_user: dict = Depends(get_current_user)):
    if not body.scheduled_at:
        raise HTTPException(status_code=400, detail="scheduled_at is required")
    if body.scheduled_at <= datetime.utcnow():
        raise HTTPException(status_code=400, detail="scheduled_at must be in the future")
    admin = get_admin_client()
    eta = estimate_eta(body.pickup_lat, body.pickup_lng, body.dropoff_lat, body.dropoff_lng)
    ride = {
        "passenger_id": current_user["id"],
        "pickup_lat": body.pickup_lat, "pickup_lng": body.pickup_lng,
        "dropoff_lat": body.dropoff_lat, "dropoff_lng": body.dropoff_lng,
        "pickup_address": body.pickup_address, "dropoff_address": body.dropoff_address,
        "ride_type": body.ride_type,
        "status": "scheduled",
        "distance_km": eta["ride_distance_km"],
        "duration_min": eta["ride_duration_min"],
        "scheduled_at": body.scheduled_at.isoformat(),
        "notes": body.notes,
    }
    result = admin.table("rides").insert(ride).execute()
    return result.data[0]
