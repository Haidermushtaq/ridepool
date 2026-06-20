from fastapi import APIRouter, HTTPException, Depends
from core.auth import get_current_user
from core.supabase_client import get_admin_client
from models.promo import PromoValidateRequest, PromoCreate

router = APIRouter(prefix="/promo", tags=["promo"])


@router.post("/validate")
def validate_promo(body: PromoValidateRequest, current_user: dict = Depends(get_current_user)):
    admin = get_admin_client()
    result = admin.table("promo_codes").select("*").eq("code", body.code.upper()).single().execute()
    if not result.data:
        raise HTTPException(status_code=404, detail="Promo code not found")

    promo = result.data
    if promo.get("uses", 0) >= promo.get("max_uses", 0):
        raise HTTPException(status_code=400, detail="Promo code has reached its usage limit")

    from datetime import datetime
    if promo.get("expires_at") and datetime.fromisoformat(promo["expires_at"]) < datetime.utcnow():
        raise HTTPException(status_code=400, detail="Promo code has expired")

    if body.ride_type and promo.get("ride_type") and promo["ride_type"] != body.ride_type:
        raise HTTPException(status_code=400, detail=f"Promo only valid for {promo['ride_type']} rides")

    discount_amount = None
    if body.amount:
        discount_amount = round(body.amount * promo["discount_percent"] / 100, 2)

    return {
        "valid": True,
        "discount_percent": promo["discount_percent"],
        "discount_amount": discount_amount,
        "code": promo["code"],
    }
