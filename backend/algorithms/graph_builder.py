import math
from typing import Dict, Any


NODES = {
    "F7_Markaz":         {"display": "F-7 Markaz",          "lat": 33.7215, "lng": 73.0617},
    "Blue_Area":         {"display": "Blue Area",            "lat": 33.7294, "lng": 73.0931},
    "G6_Markaz":         {"display": "G-6 Markaz",          "lat": 33.7225, "lng": 73.0892},
    "Rawalpindi_Saddar": {"display": "Rawalpindi Saddar",    "lat": 33.5973, "lng": 73.0479},
    "Bahria_Gate1":      {"display": "Bahria Town Gate 1",  "lat": 33.5281, "lng": 73.1918},
    "DHA_Phase2":        {"display": "DHA Phase 2",         "lat": 33.5545, "lng": 73.1230},
    "Gulberg_Green":     {"display": "Gulberg Green",       "lat": 33.5756, "lng": 72.9878},
    "Faizabad":          {"display": "Faizabad",            "lat": 33.7001, "lng": 73.0694},
    "Pak_Secretariat":   {"display": "Pak Secretariat",    "lat": 33.7295, "lng": 73.0975},
    "Centaurus":         {"display": "Centaurus Mall",      "lat": 33.7177, "lng": 73.0711},
    "E11_Markaz":        {"display": "E-11 Markaz",         "lat": 33.7443, "lng": 73.0197},
    "I8_Markaz":         {"display": "I-8 Markaz",          "lat": 33.6759, "lng": 73.0622},
    "Kacheri_Chowk":     {"display": "Kacheri Chowk",       "lat": 33.5978, "lng": 73.0567},
    "New_Airport":       {"display": "New Islamabad Airport","lat": 33.5526, "lng": 72.8266},
    "Golra_More":        {"display": "Golra More",          "lat": 33.6656, "lng": 72.9911},
}

# Edges: (node_a, node_b, distance_km)
EDGES = [
    ("F7_Markaz",       "Blue_Area",         5.5),
    ("F7_Markaz",       "Centaurus",         2.0),
    ("F7_Markaz",       "G6_Markaz",         4.0),
    ("F7_Markaz",       "Faizabad",          3.5),
    ("Blue_Area",       "G6_Markaz",         1.5),
    ("Blue_Area",       "Pak_Secretariat",   0.8),
    ("G6_Markaz",       "Pak_Secretariat",   1.2),
    ("Centaurus",       "Faizabad",          2.5),
    ("Centaurus",       "E11_Markaz",        6.0),
    ("Faizabad",        "I8_Markaz",         3.0),
    ("Faizabad",        "Kacheri_Chowk",    12.5),
    ("I8_Markaz",       "DHA_Phase2",       11.0),
    ("I8_Markaz",       "Rawalpindi_Saddar", 10.5),
    ("E11_Markaz",      "Golra_More",        5.0),
    ("Golra_More",      "New_Airport",      15.0),
    ("Golra_More",      "Gulberg_Green",     8.0),
    ("DHA_Phase2",      "Rawalpindi_Saddar", 7.0),
    ("DHA_Phase2",      "Bahria_Gate1",      8.5),
    ("Rawalpindi_Saddar","Kacheri_Chowk",    1.5),
    ("Kacheri_Chowk",   "Gulberg_Green",     8.0),
    ("New_Airport",     "Gulberg_Green",    18.0),
    ("G6_Markaz",       "Faizabad",          4.5),
    ("I8_Markaz",       "Kacheri_Chowk",     9.5),
]


def build_pakistan_graph() -> Dict[str, Any]:
    adjacency: Dict[str, Dict[str, float]] = {nid: {} for nid in NODES}
    edges_list = []

    for a, b, dist in EDGES:
        adjacency[a][b] = dist
        adjacency[b][a] = dist
        edges_list.append({"from": a, "to": b, "weight": dist})

    nodes_list = [
        {
            "id": nid,
            "display": meta["display"],
            "lat": meta["lat"],
            "lng": meta["lng"],
        }
        for nid, meta in NODES.items()
    ]

    return {
        "nodes": nodes_list,
        "edges": edges_list,
        "adjacency": adjacency,
        "node_metadata": NODES,
    }


# Keep grid graph for generic visualizer use
def build_grid_graph(rows: int = 4, cols: int = 4, min_weight: int = 1, max_weight: int = 9, seed: int = 42):
    import random
    rng = random.Random(seed)
    nodes = []
    adj: Dict[str, Dict[str, int]] = {}
    edges = []
    seen = set()

    for r in range(rows):
        for c in range(cols):
            nid = f"{r}_{c}"
            nodes.append({"id": nid, "label": f"N{r*cols+c}", "row": r, "col": c, "x": c*100+50, "y": r*100+50})
            adj[nid] = {}

    for r in range(rows):
        for c in range(cols):
            nid = f"{r}_{c}"
            for dr, dc in [(0, 1), (1, 0)]:
                nr, nc = r + dr, c + dc
                if 0 <= nr < rows and 0 <= nc < cols:
                    nb = f"{nr}_{nc}"
                    key = tuple(sorted([nid, nb]))
                    if key not in seen:
                        w = rng.randint(min_weight, max_weight)
                        adj[nid][nb] = w
                        adj[nb][nid] = w
                        edges.append({"from": nid, "to": nb, "weight": w})
                        seen.add(key)

    return {"nodes": nodes, "edges": edges, "adjacency": adj}


if __name__ == "__main__":
    data = build_pakistan_graph()
    print(f"Nodes: {len(data['nodes'])}")
    print(f"Edges: {len(data['edges'])}")
    print("Sample adjacency for F7_Markaz:", data["adjacency"]["F7_Markaz"])
