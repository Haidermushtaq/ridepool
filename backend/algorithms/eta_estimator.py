import math
from typing import Dict, Any

AVG_SPEED_KMH = 30.0


def haversine(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    R = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def estimate_eta(
    pickup_lat: float,
    pickup_lng: float,
    dropoff_lat: float,
    dropoff_lng: float,
    driver_lat: float = None,
    driver_lng: float = None,
) -> Dict[str, Any]:
    ride_distance_km = haversine(pickup_lat, pickup_lng, dropoff_lat, dropoff_lng)
    ride_duration_min = (ride_distance_km / AVG_SPEED_KMH) * 60

    driver_to_pickup_km = 0.0
    driver_eta_min = 0.0
    if driver_lat is not None and driver_lng is not None:
        driver_to_pickup_km = haversine(driver_lat, driver_lng, pickup_lat, pickup_lng)
        driver_eta_min = (driver_to_pickup_km / AVG_SPEED_KMH) * 60

    return {
        "ride_distance_km": round(ride_distance_km, 2),
        "ride_duration_min": round(ride_duration_min, 1),
        "driver_to_pickup_km": round(driver_to_pickup_km, 2),
        "driver_eta_min": round(driver_eta_min, 1),
        "total_trip_min": round(driver_eta_min + ride_duration_min, 1),
    }


if __name__ == "__main__":
    result = estimate_eta(33.6844, 73.0479, 33.7294, 73.0931, 33.6700, 73.0400)
    print(result)
