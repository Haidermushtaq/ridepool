from pydantic import BaseModel
from typing import Optional


class LocationUpdate(BaseModel):
    lat: float
    lng: float
    bearing: Optional[float] = 0.0


class NearbyDriversRequest(BaseModel):
    lat: float
    lng: float
    radius_km: float = 5.0
