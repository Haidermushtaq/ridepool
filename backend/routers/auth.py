from fastapi import APIRouter, HTTPException, Depends
from gotrue.errors import AuthApiError
from core.supabase_client import get_client, get_admin_client
from core.auth import get_current_user
from models.auth import RegisterRequest, LoginRequest, RefreshRequest, ForgotPasswordRequest

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", status_code=201)
def register(req: RegisterRequest):
    if req.role not in ("passenger", "driver"):
        raise HTTPException(status_code=400, detail="role must be 'passenger' or 'driver'")
    sb = get_client()
    try:
        res = sb.auth.sign_up({"email": req.email, "password": req.password})
    except AuthApiError as e:
        raise HTTPException(status_code=400, detail=str(e))

    if not res.user:
        raise HTTPException(status_code=400, detail="Registration failed")

    admin = get_admin_client()
    profile = {
        "id": res.user.id,
        "email": req.email,
        "full_name": req.full_name,
        "phone": req.phone,
        "role": req.role,
        "rating": 5.0,
        "total_trips": 0,
    }
    admin.table("profiles").insert(profile).execute()

    return {
        "access_token": res.session.access_token if res.session else None,
        "refresh_token": res.session.refresh_token if res.session else None,
        "profile": profile,
    }


@router.post("/login")
def login(req: LoginRequest):
    sb = get_client()
    try:
        res = sb.auth.sign_in_with_password({"email": req.email, "password": req.password})
    except AuthApiError as e:
        raise HTTPException(status_code=401, detail="Invalid credentials")

    admin = get_admin_client()
    profile = admin.table("profiles").select("*").eq("id", res.user.id).single().execute()

    return {
        "access_token": res.session.access_token,
        "refresh_token": res.session.refresh_token,
        "profile": profile.data,
    }


@router.post("/logout")
def logout(current_user: dict = Depends(get_current_user)):
    sb = get_client()
    try:
        sb.auth.sign_out()
    except Exception:
        pass
    return {"message": "Logged out"}


@router.post("/refresh")
def refresh(req: RefreshRequest):
    sb = get_client()
    try:
        res = sb.auth.refresh_session(req.refresh_token)
    except AuthApiError as e:
        raise HTTPException(status_code=401, detail="Invalid refresh token")
    return {
        "access_token": res.session.access_token,
        "refresh_token": res.session.refresh_token,
    }


@router.post("/forgot-password")
def forgot_password(req: ForgotPasswordRequest):
    sb = get_client()
    try:
        sb.auth.reset_password_for_email(req.email)
    except AuthApiError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return {"message": "Password reset email sent"}


@router.get("/me")
def get_me(current_user: dict = Depends(get_current_user)):
    return current_user
