from pydantic import BaseModel
from typing import Optional


class RatingCreate(BaseModel):
    ride_id: str
    ratee_id: str
    rating: float
    comment: Optional[str] = None
