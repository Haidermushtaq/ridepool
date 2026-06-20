from fastapi import APIRouter, Depends
from pydantic import BaseModel
from typing import List
from core.auth import get_current_user
from core.supabase_client import get_admin_client
from algorithms.greedy_match import greedy_match
from algorithms.dp_optimizer import optimize_route

router = APIRouter(prefix="/matching", tags=["matching"])


class Stop(BaseModel):
    id: str
    lat: float
    lng: float
    type: str  # pickup | dropoff
    passenger_id: str


@router.post("/pool")
def pool_match(current_user: dict = Depends(get_current_user)):
    admin = get_admin_client()
    result = admin.table("rides").select("*").eq("status", "searching").eq("ride_type", "pool").execute()
    rides = result.data or []

    requests = [
        {"id": r["id"], "pickup_lat": r["pickup_lat"], "pickup_lng": r["pickup_lng"],
         "dropoff_lat": r["dropoff_lat"], "dropoff_lng": r["dropoff_lng"]}
        for r in rides
    ]
    groups = greedy_match(requests)

    for g in groups:
        if g["size"] > 1:
            for pid in g["passenger_ids"]:
                admin.table("rides").update({"status": "matched"}).eq("id", pid).execute()

    return {
        "groups": groups,
        "total_searching": len(rides),
        "groups_formed": len(groups),
        "rides_pooled": sum(g["size"] for g in groups if g["size"] > 1),
    }


@router.post("/optimize")
def optimize(stops: List[Stop], current_user: dict = Depends(get_current_user)):
    return optimize_route([s.model_dump() for s in stops])
