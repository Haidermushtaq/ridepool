from typing import Dict, List, Optional
from fastapi import APIRouter
from pydantic import BaseModel

from algorithms.dijkstra import dijkstra
from algorithms.dp_optimizer import optimize_route
from algorithms.graph_builder import build_pakistan_graph, build_grid_graph
from algorithms.greedy_match import greedy_match

router = APIRouter(prefix="/algorithm", tags=["algorithm"])


class DijkstraRequest(BaseModel):
    start_node: str
    target_node: Optional[str] = None
    graph: Optional[Dict[str, Dict[str, float]]] = None  # uses Pakistan graph if omitted


class Stop(BaseModel):
    id: str
    lat: float
    lng: float
    type: str = "pickup"
    passenger_id: str = ""


MOCK_REQUESTS = [
    {"id": "r1", "pickup_lat": 33.7215, "pickup_lng": 73.0617, "dropoff_lat": 33.7294, "dropoff_lng": 73.0931},
    {"id": "r2", "pickup_lat": 33.7225, "pickup_lng": 73.0650, "dropoff_lat": 33.7201, "dropoff_lng": 73.0784},
    {"id": "r3", "pickup_lat": 33.7001, "pickup_lng": 73.0694, "dropoff_lat": 33.6759, "dropoff_lng": 73.0622},
    {"id": "r4", "pickup_lat": 33.5973, "pickup_lng": 73.0479, "dropoff_lat": 33.5281, "dropoff_lng": 73.1918},
    {"id": "r5", "pickup_lat": 33.6656, "pickup_lng": 72.9911, "dropoff_lat": 33.5526, "dropoff_lng": 72.8266},
]

MOCK_STOPS = [
    {"id": "s1", "lat": 33.7215, "lng": 73.0617, "type": "pickup",  "passenger_id": "p1"},
    {"id": "s2", "lat": 33.7225, "lng": 73.0892, "type": "pickup",  "passenger_id": "p2"},
    {"id": "s3", "lat": 33.7294, "lng": 73.0931, "type": "dropoff", "passenger_id": "p1"},
    {"id": "s4", "lat": 33.7295, "lng": 73.0975, "type": "dropoff", "passenger_id": "p2"},
    {"id": "s5", "lat": 33.7001, "lng": 73.0694, "type": "pickup",  "passenger_id": "p3"},
    {"id": "s6", "lat": 33.6759, "lng": 73.0622, "type": "dropoff", "passenger_id": "p3"},
]


@router.get("/demo-graph")
def demo_graph():
    return build_pakistan_graph()


@router.post("/dijkstra")
def run_dijkstra(req: DijkstraRequest):
    graph_data = build_pakistan_graph()
    graph = req.graph if req.graph else graph_data["adjacency"]
    return dijkstra(graph, req.start_node, req.target_node)


@router.post("/matching-demo")
def matching_demo():
    groups = greedy_match(MOCK_REQUESTS)
    return {
        "requests": MOCK_REQUESTS,
        "groups": groups,
        "total_requests": len(MOCK_REQUESTS),
        "groups_formed": len(groups),
        "rides_pooled": sum(g["size"] for g in groups if g["size"] > 1),
    }


@router.post("/route-optimize")
def route_optimize(stops: Optional[List[Stop]] = None):
    if stops:
        data = [s.model_dump() for s in stops]
    else:
        data = MOCK_STOPS
    return optimize_route(data)


# Legacy grid-graph demo (kept for frontend compatibility)
@router.get("/demo")
def get_grid_demo():
    graph_data = build_grid_graph(rows=4, cols=4)
    result = dijkstra(graph_data["adjacency"], "0_0")
    return {
        "graph": {"nodes": graph_data["nodes"], "edges": graph_data["edges"]},
        "start_node": "0_0",
        "steps": result["steps"],
        "final_distances": result["distances"],
    }


@router.get("/dp-demo")
def dp_demo():
    result = optimize_route(MOCK_STOPS)
    return {"stops": MOCK_STOPS, "result": result}
