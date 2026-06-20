import math
from typing import List, Dict, Any


PICKUP_THRESHOLD_KM = 3.0
BEARING_THRESHOLD_DEG = 45.0
MAX_POOL_SIZE = 3


def haversine(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    R = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def bearing(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dlambda = math.radians(lon2 - lon1)
    x = math.sin(dlambda) * math.cos(phi2)
    y = math.cos(phi1) * math.sin(phi2) - math.sin(phi1) * math.cos(phi2) * math.cos(dlambda)
    return (math.degrees(math.atan2(x, y)) + 360) % 360


def bearing_diff(b1: float, b2: float) -> float:
    diff = abs(b1 - b2) % 360
    return diff if diff <= 180 else 360 - diff


def _ride_bearing(ride: Dict) -> float:
    return bearing(ride["pickup_lat"], ride["pickup_lng"], ride["dropoff_lat"], ride["dropoff_lng"])


def _ride_distance(ride: Dict) -> float:
    return haversine(ride["pickup_lat"], ride["pickup_lng"], ride["dropoff_lat"], ride["dropoff_lng"])


def greedy_match(rides: List[Dict]) -> List[Dict[str, Any]]:
    if not rides:
        return []

    used = [False] * len(rides)
    groups = []

    for i in range(len(rides)):
        if used[i]:
            continue

        group = [rides[i]]
        used[i] = True
        b_i = _ride_bearing(rides[i])

        for j in range(i + 1, len(rides)):
            if used[j] or len(group) >= MAX_POOL_SIZE:
                continue

            d_pickup = haversine(
                rides[i]["pickup_lat"], rides[i]["pickup_lng"],
                rides[j]["pickup_lat"], rides[j]["pickup_lng"],
            )
            b_j = _ride_bearing(rides[j])

            if d_pickup <= PICKUP_THRESHOLD_KM and bearing_diff(b_i, b_j) <= BEARING_THRESHOLD_DEG:
                group.append(rides[j])
                used[j] = True

        # Compute savings
        individual_total = sum(_ride_distance(r) for r in group)
        pooled_route = _approx_pooled_distance(group)
        savings_pct = round((1 - pooled_route / individual_total) * 100, 1) if individual_total > 0 else 0.0

        groups.append({
            "passenger_ids": [r["id"] for r in group],
            "size": len(group),
            "rides": group,
            "route": _build_route(group),
            "individual_distance_km": round(individual_total, 2),
            "pooled_distance_km": round(pooled_route, 2),
            "savings_percent": max(0.0, savings_pct),
        })

    return groups


def _approx_pooled_distance(group: List[Dict]) -> float:
    if len(group) == 1:
        return _ride_distance(group[0])
    # Pickup centroid → each dropoff heuristic
    clat = sum(r["pickup_lat"] for r in group) / len(group)
    clng = sum(r["pickup_lng"] for r in group) / len(group)
    # Travel from first pickup to centroid, then to each dropoff
    dist = haversine(group[0]["pickup_lat"], group[0]["pickup_lng"], clat, clng)
    for r in group:
        dist += haversine(clat, clng, r["dropoff_lat"], r["dropoff_lng"])
    return dist


def _build_route(group: List[Dict]) -> List[Dict]:
    stops = []
    for r in group:
        stops.append({"type": "pickup", "passenger_id": r["id"],
                       "lat": r["pickup_lat"], "lng": r["pickup_lng"]})
    for r in group:
        stops.append({"type": "dropoff", "passenger_id": r["id"],
                       "lat": r["dropoff_lat"], "lng": r["dropoff_lng"]})
    return stops


if __name__ == "__main__":
    test_rides = [
        {"id": "r1", "pickup_lat": 33.6844, "pickup_lng": 73.0479, "dropoff_lat": 33.7294, "dropoff_lng": 73.0931},
        {"id": "r2", "pickup_lat": 33.6888, "pickup_lng": 73.0551, "dropoff_lat": 33.7201, "dropoff_lng": 73.0784},
        {"id": "r3", "pickup_lat": 33.6901, "pickup_lng": 73.0601, "dropoff_lat": 33.7350, "dropoff_lng": 73.1050},
        {"id": "r4", "pickup_lat": 33.6100, "pickup_lng": 72.9500, "dropoff_lat": 33.5500, "dropoff_lng": 72.8800},
    ]
    result = greedy_match(test_rides)
    for g in result:
        print(f"Group {g['passenger_ids']}: savings {g['savings_percent']}%")
