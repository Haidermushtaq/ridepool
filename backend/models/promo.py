from pydantic import BaseModel
from typing import Optional


class PromoValidateRequest(BaseModel):
    code: str
    ride_type: Optional[str] = None
    amount: Optional[float] = None


class PromoCreate(BaseModel):
    code: str
    discount_percent: float
    max_uses: int = 100
    expires_at: Optional[str] = None
    ride_type: Optional[str] = None
