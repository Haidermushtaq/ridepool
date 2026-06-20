import heapq
from typing import Dict, Any, Optional


def dijkstra(graph: Dict[str, Dict[str, float]], start: str, target: Optional[str] = None) -> Dict[str, Any]:
    distances = {node: float("inf") for node in graph}
    distances[start] = 0
    pq = [(0, start)]
    visited: list = []
    previous: Dict[str, Any] = {node: None for node in graph}
    steps = []
    step_num = 0

    node_labels = {n: n.replace("_", " ").replace("Markaz", "Markaz").replace("Saddar", "Saddar") for n in graph}

    while pq:
        current_dist, current_node = heapq.heappop(pq)

        if current_node in visited:
            continue

        visited.append(current_node)
        step_num += 1

        neighbors_updated = []
        for neighbor, weight in graph.get(current_node, {}).items():
            new_dist = current_dist + weight
            if new_dist < distances[neighbor]:
                distances[neighbor] = new_dist
                previous[neighbor] = current_node
                heapq.heappush(pq, (new_dist, neighbor))
                neighbors_updated.append(f"{neighbor}({new_dist:.1f})")

        if step_num == 1:
            desc = (
                f"Start at {node_labels[current_node]}. "
                f"Set all distances to infinity, source to 0. "
                f"Initialize priority queue with source node."
            )
        elif neighbors_updated:
            desc = (
                f"Visit {node_labels[current_node]} (cost {current_dist:.1f}). "
                f"Update neighbors: {', '.join(neighbors_updated)}."
            )
        else:
            desc = (
                f"Visit {node_labels[current_node]} (cost {current_dist:.1f}). "
                f"No neighbor distances improved."
            )

        steps.append({
            "step": step_num,
            "current_node": current_node,
            "visited": list(visited),
            "distances": {k: (round(v, 2) if v != float("inf") else -1) for k, v in distances.items()},
            "description": desc,
        })

        if target and current_node == target:
            break

    # Reconstruct path to target (or report no path possible)
    path = []
    total_distance = 0.0
    end = target if target and target in graph else None

    if end and distances[end] != float("inf"):
        cur = end
        while cur is not None:
            path.append(cur)
            cur = previous[cur]
        path.reverse()
        total_distance = round(distances[end], 2)

    return {
        "path": path,
        "total_distance": total_distance,
        "steps": steps,
        "distances": {k: (round(v, 2) if v != float("inf") else -1) for k, v in distances.items()},
        "previous": {k: v for k, v in previous.items() if v is not None},
    }


if __name__ == "__main__":
    from graph_builder import build_pakistan_graph
    data = build_pakistan_graph()
    result = dijkstra(data["adjacency"], "F7_Markaz", "New_Airport")
    print("Path:", result["path"])
    print("Distance:", result["total_distance"], "km")
    print("Steps:", len(result["steps"]))
