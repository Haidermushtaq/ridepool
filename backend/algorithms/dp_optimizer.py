import math
from typing import List, Dict, Any


def haversine(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    R = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def _build_dist_matrix(stops: List[Dict]) -> List[List[float]]:
    n = len(stops)
    d = [[0.0] * n for _ in range(n)]
    for i in range(n):
        for j in range(n):
            if i != j:
                d[i][j] = haversine(stops[i]["lat"], stops[i]["lng"], stops[j]["lat"], stops[j]["lng"])
    return d


def _naive_distance(stops: List[Dict]) -> float:
    total = 0.0
    for i in range(len(stops) - 1):
        total += haversine(stops[i]["lat"], stops[i]["lng"], stops[i+1]["lat"], stops[i+1]["lng"])
    return round(total, 3)


def _precedence_ok(order: List[int], stops: List[Dict]) -> bool:
    pos = {order[i]: i for i in range(len(order))}
    for idx, stop in enumerate(stops):
        if stop.get("type") == "dropoff":
            pid = stop.get("passenger_id")
            pickup_idx = next(
                (i for i, s in enumerate(stops) if s.get("passenger_id") == pid and s.get("type") == "pickup"),
                None,
            )
            if pickup_idx is not None and pos[pickup_idx] > pos[idx]:
                return False
    return True


def _bitmask_dp(stops: List[Dict], dist: List[List[float]]) -> List[int]:
    n = len(stops)
    INF = float("inf")
    dp = [[INF] * n for _ in range(1 << n)]
    parent = [[-1] * n for _ in range(1 << n)]

    # Build pickup->dropoff map for precedence
    pickup_of: Dict[str, int] = {}
    for i, s in enumerate(stops):
        if s.get("type") == "pickup":
            pickup_of[s.get("passenger_id", "")] = i

    def dropoff_pickup_satisfied(mask: int, next_node: int) -> bool:
        s = stops[next_node]
        if s.get("type") == "dropoff":
            pid = s.get("passenger_id", "")
            pi = pickup_of.get(pid)
            if pi is not None and not (mask >> pi & 1):
                return False
        return True

    dp[1 << 0][0] = 0.0  # start at node 0

    for mask in range(1, 1 << n):
        for last in range(n):
            if dp[mask][last] == INF:
                continue
            if not (mask >> last & 1):
                continue
            for nxt in range(n):
                if mask >> nxt & 1:
                    continue
                if not dropoff_pickup_satisfied(mask, nxt):
                    continue
                new_mask = mask | (1 << nxt)
                new_dist = dp[mask][last] + dist[last][nxt]
                if new_dist < dp[new_mask][nxt]:
                    dp[new_mask][nxt] = new_dist
                    parent[new_mask][nxt] = last

    full_mask = (1 << n) - 1
    best_dist = INF
    best_last = 0
    for last in range(n):
        if dp[full_mask][last] < best_dist:
            best_dist = dp[full_mask][last]
            best_last = last

    path = []
    mask = full_mask
    curr = best_last
    while curr != -1:
        path.append(curr)
        prev = parent[mask][curr]
        mask ^= 1 << curr
        curr = prev
    path.reverse()
    return path


def _nearest_neighbor(stops: List[Dict], dist: List[List[float]]) -> List[int]:
    n = len(stops)
    visited = [False] * n
    order = [0]
    visited[0] = True

    pickup_of: Dict[str, int] = {}
    for i, s in enumerate(stops):
        if s.get("type") == "pickup":
            pickup_of[s.get("passenger_id", "")] = i

    while len(order) < n:
        cur = order[-1]
        best = -1
        best_d = float("inf")
        for nxt in range(n):
            if visited[nxt]:
                continue
            s = stops[nxt]
            if s.get("type") == "dropoff":
                pid = s.get("passenger_id", "")
                pi = pickup_of.get(pid)
                if pi is not None and pi not in order:
                    continue
            if dist[cur][nxt] < best_d:
                best_d = dist[cur][nxt]
                best = nxt
        if best == -1:
            # fallback: pick any unvisited
            best = next(i for i in range(n) if not visited[i])
        order.append(best)
        visited[best] = True

    return order


def optimize_route(stops: List[Dict]) -> Dict[str, Any]:
    n = len(stops)
    if n == 0:
        return {"optimized_order": [], "optimized_distance": 0.0, "naive_distance": 0.0, "savings_percent": 0.0}
    if n == 1:
        return {"optimized_order": stops, "optimized_distance": 0.0, "naive_distance": 0.0, "savings_percent": 0.0}

    dist = _build_dist_matrix(stops)
    naive_dist = _naive_distance(stops)

    if n <= 8:
        path = _bitmask_dp(stops, dist)
        method = "bitmask_dp"
    else:
        path = _nearest_neighbor(stops, dist)
        method = "nearest_neighbor_greedy"

    opt_dist = sum(dist[path[i]][path[i+1]] for i in range(len(path) - 1))
    opt_dist = round(opt_dist, 3)
    naive_dist_calc = round(sum(dist[i][i+1] for i in range(n-1)), 3)

    savings = round((1 - opt_dist / naive_dist_calc) * 100, 1) if naive_dist_calc > 0 else 0.0

    return {
        "optimized_order": [stops[i] for i in path],
        "optimized_distance": opt_dist,
        "naive_distance": naive_dist_calc,
        "savings_percent": max(0.0, savings),
        "method": method,
        "order_indices": path,
        "segment_distances": [round(dist[path[i]][path[i+1]], 3) for i in range(len(path)-1)],
    }


if __name__ == "__main__":
    stops = [
        {"id": "s1", "lat": 33.6844, "lng": 73.0479, "type": "pickup",  "passenger_id": "p1"},
        {"id": "s2", "lat": 33.6888, "lng": 73.0551, "type": "pickup",  "passenger_id": "p2"},
        {"id": "s3", "lat": 33.7294, "lng": 73.0931, "type": "dropoff", "passenger_id": "p1"},
        {"id": "s4", "lat": 33.7201, "lng": 73.0784, "type": "dropoff", "passenger_id": "p2"},
    ]
    result = optimize_route(stops)
    print("Method:", result["method"])
    print("Optimized distance:", result["optimized_distance"], "km")
    print("Naive distance:", result["naive_distance"], "km")
    print("Savings:", result["savings_percent"], "%")
    print("Order:", [s["id"] for s in result["optimized_order"]])
