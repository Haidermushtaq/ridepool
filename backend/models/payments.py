from pydantic import BaseModel
from typing import Optional


class PaymentIntentRequest(BaseModel):
    ride_id: str
    amount: float
    currency: str = "pkr"


class PaymentConfirmRequest(BaseModel):
    payment_intent_id: str
    ride_id: str
