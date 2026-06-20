from typing import Dict, Any


BASE = 50
PER_KM = 25
PER_MIN = 3


def calculate_fare(
    distance_km: float,
    duration_min: float,
    ride_type: str,
    surge: float = 1.0,
    pool_size: int = 1,
) -> Dict[str, Any]:
    raw = BASE + (distance_km * PER_KM) + (duration_min * PER_MIN)
    surged = raw * surge

    discount = 0.0
    if ride_type == "pool":
        discount = 0.40 if pool_size >= 3 else 0.25
        fare = surged * (1 - discount)
    else:
        fare = surged

    return {
        "passenger_fare": round(fare, 2),
        "driver_earnings": round(fare * 0.80, 2),
        "platform_fee": round(fare * 0.20, 2),
        "pool_discount_percent": int(discount * 100) if ride_type == "pool" else 0,
        "surge_multiplier": surge,
        "base_fare": round(raw, 2),
        "distance_km": round(distance_km, 2),
        "duration_min": round(duration_min, 1),
    }


if __name__ == "__main__":
    print(calculate_fare(10, 20, "solo"))
    print(calculate_fare(10, 20, "pool", pool_size=2))
    print(calculate_fare(10, 20, "pool", surge=1.5, pool_size=3))
