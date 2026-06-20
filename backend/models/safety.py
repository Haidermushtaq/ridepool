from pydantic import BaseModel
from typing import Optional


class SOSCreate(BaseModel):
    ride_id: Optional[str] = None
    lat: Optional[float] = None
    lng: Optional[float] = None
    message: Optional[str] = None


class SafetyContactCreate(BaseModel):
    name: str
    phone: str
    relationship: Optional[str] = None
