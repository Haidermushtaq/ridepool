from fastapi import APIRouter, HTTPException, Depends
from core.auth import get_current_user
from core.supabase_client import get_admin_client
from core.config import settings

router = APIRouter(prefix="/payments", tags=["payments"])

# Stripe is optional — only initialised when the key is configured
def _get_stripe():
    try:
        import stripe as _stripe
        _stripe.api_key = settings.stripe_secret_key
        return _stripe
    except ImportError:
        raise HTTPException(status_code=503, detail="Stripe not configured")


@router.post("/intent")
def create_intent(body: dict, current_user: dict = Depends(get_current_user)):
    amount = body.get("amount", 0)
    if not isinstance(amount, (int, float)) or amount <= 0:
        raise HTTPException(status_code=400, detail="amount must be a positive number")
    s = _get_stripe()
    try:
        intent = s.PaymentIntent.create(
            amount=int(amount * 100),
            currency=body.get("currency", "pkr"),
            metadata={"ride_id": body.get("ride_id", ""), "user_id": current_user["id"]},
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

    admin = get_admin_client()
    admin.table("payments").insert({
        "ride_id": body.get("ride_id"),
        "user_id": current_user["id"],
        "amount": body.get("amount"),
        "currency": body.get("currency", "pkr"),
        "stripe_payment_intent_id": intent["id"],
        "status": "pending",
    }).execute()
    return {"client_secret": intent["client_secret"], "payment_intent_id": intent["id"]}


@router.post("/confirm")
def confirm_payment(body: dict, current_user: dict = Depends(get_current_user)):
    admin = get_admin_client()
    payment = admin.table("payments").select("*").eq(
        "stripe_payment_intent_id", body.get("payment_intent_id")
    ).single().execute()
    if not payment.data:
        raise HTTPException(status_code=404, detail="Payment not found")
    if payment.data["user_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not your payment")
    result = admin.table("payments").update({"status": "completed"}).eq(
        "id", payment.data["id"]
    ).execute()
    return result.data[0]


@router.get("/history")
def payment_history(current_user: dict = Depends(get_current_user)):
    admin = get_admin_client()
    result = admin.table("payments").select("*").eq("user_id", current_user["id"]).order(
        "created_at", desc=True
    ).execute()
    return result.data or []


@router.post("/refund/{payment_id}")
def refund(payment_id: str, current_user: dict = Depends(get_current_user)):
    if current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    admin = get_admin_client()
    payment = admin.table("payments").select("*").eq("id", payment_id).single().execute()
    if not payment.data:
        raise HTTPException(status_code=404, detail="Payment not found")
    s = _get_stripe()
    try:
        s.Refund.create(payment_intent=payment.data["stripe_payment_intent_id"])
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
    admin.table("payments").update({"status": "refunded"}).eq("id", payment_id).execute()
    return {"message": "Refunded"}
