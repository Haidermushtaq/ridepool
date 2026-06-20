import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from core.config import settings

logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")
logger = logging.getLogger(__name__)

app = FastAPI(
    title="Dynamic Ride Pooling API",
    version="2.1.0",
    description="DAA project — Dijkstra shortest path, greedy pool matching, bitmask DP route optimization",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list if settings.app_env == "production" else ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from routers import algorithm, admin, driver, matching, notifications, payments, profiles, promo, ratings, rides, safety
from routers.auth import router as auth_router

app.include_router(auth_router)
app.include_router(profiles.router)
app.include_router(rides.router)
app.include_router(driver.router)
app.include_router(matching.router)
app.include_router(payments.router)
app.include_router(ratings.router)
app.include_router(notifications.router)
app.include_router(safety.router)
app.include_router(promo.router)
app.include_router(algorithm.router)
app.include_router(admin.router)


@app.get("/")
def root():
    return {
        "message": "Dynamic Ride Pooling API",
        "version": "2.0.0",
        "status": "running",
        "docs": "/docs",
        "env": settings.app_env,
    }


@app.on_event("startup")
async def startup():
    logger.info(f"Starting up in {settings.app_env} mode")
    if not settings.supabase_url:
        logger.warning("SUPABASE_URL not set — DB operations will fail")
    if not settings.stripe_secret_key:
        logger.warning("STRIPE_SECRET_KEY not set — payment endpoints will fail")
