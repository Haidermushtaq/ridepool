from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class RideRequest(BaseModel):
    pickup_lat: float
    pickup_lng: float
    dropoff_lat: float
    dropoff_lng: float
    pickup_address: str = ""
    dropoff_address: str = ""
    ride_type: str = "solo"  # solo | pool
    scheduled_at: Optional[datetime] = None
    notes: Optional[str] = None


class FareEstimateRequest(BaseModel):
    pickup_lat: float
    pickup_lng: float
    dropoff_lat: float
    dropoff_lng: float
    ride_type: str = "solo"
    pool_size: int = 1


class RateRideRequest(BaseModel):
    rating: float  # 1–5
    comment: Optional[str] = None
    tags: Optional[list[str]] = None
