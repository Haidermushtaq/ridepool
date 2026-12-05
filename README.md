# RidePool

RidePool is my Design and Analysis of Algorithms (DAA) course project. It is a dynamic ride pooling system: riders ask for trips, the backend groups riders going the same way, and it orders the pickups and dropoffs so the shared route is as short as possible. A live algorithm visualiser in the web app shows each algorithm step by step.

The repo has three parts:

| Folder | What it is |
| --- | --- |
| `backend/` | FastAPI API with the algorithms, auth, rides, payments and admin |
| `web/` | React + TypeScript + Vite + Tailwind web app, including the algorithm visualiser |
| `ridepool_app/` | Flutter mobile app |

## The algorithms

All of them live in `backend/algorithms/`. In the table, V is the number of nodes in the road graph, E the number of roads, n the number of ride requests, and k the number of stops in one pool.

| Algorithm | File | What it does | Time |
| --- | --- | --- | --- |
| Dijkstra's shortest path | `dijkstra.py` | Shortest path on a road graph of 15 places in Islamabad and Rawalpindi (23 roads, distances in km). Records every step for the visualiser. | O(V · (V + E)) as written, see below |
| Greedy pool matching | `greedy_match.py` | Takes each unmatched ride and adds later rides whose pickup is within 3 km and whose direction is within 45 degrees, up to 3 riders per pool. | O(n²) |
| Bitmask DP route optimiser | `dp_optimizer.py` | Finds the shortest order to visit all stops of a pool, starting at the first stop. A dropoff can only be added once that rider's pickup is already in the route, so every pickup comes before its dropoff. | O(2^k · k²) time, O(2^k · k) memory |
| Nearest neighbour fallback | `dp_optimizer.py` | Used instead of the DP when a pool has more than 8 stops. Always goes to the closest allowed stop next. Fast, but not always optimal. | O(k³) as written |
| ETA estimate | `eta_estimator.py` | Straight-line (haversine) distance divided by an average speed of 30 km/h, for the ride and for the driver to reach the pickup. | O(1) |
| Fare calculator | `fare_calculator.py` | 50 base + 25 per km + 3 per minute, times surge. Pool rides get 25% off, or 40% off with 3 or more riders. The driver gets 80% and the platform 20%. | O(1) |

Some notes on the complexities:

- **Dijkstra.** A textbook Dijkstra with a binary heap is O((V + E) log V). This version keeps the visited nodes in a Python list, so each "already visited?" check costs O(V), and it copies the visited list and all distances at every step for the visualiser. That makes it O(V · (V + E)) in the worst case. With 15 nodes this makes no real difference, and the step log is what the visualiser needs.
- **Greedy matching.** Each ride is compared with every later ride once, so it does n(n - 1) / 2 pair checks. The result depends on the order of the requests, and it is not guaranteed to find the best possible grouping.
- **Bitmask DP.** There are 2^k subsets of stops and k possible last stops, and each state tries k next stops. The DP only runs for up to 8 stops (4 riders), which is at most 256 × 8 × 8 = 16,384 steps.
- **Nearest neighbour.** It is k rounds of k candidates each, but the "is the pickup already in the route?" check searches a list, which adds another factor of k.

I checked these against the code: the DP gave the same answer as trying every valid order on 200 random pools, and it never put a dropoff before its pickup. Dijkstra gave the same distances as Bellman-Ford from all 15 starting points.

## Backend (FastAPI)

The API has these routers, each under its own prefix:

| Router | Prefix | Covers |
| --- | --- | --- |
| auth | `/auth` | Register, log in, log out, refresh token, forgot password, current user (Supabase Auth) |
| profiles | `/profiles` | User profiles, trip stats and saved places |
| rides | `/rides` | Request, schedule, cancel and rate rides, ride history, fare estimate |
| driver | `/driver` | Go online or offline, update location, accept or decline requests, arrive, start and complete rides, earnings |
| matching | `/matching` | Pool matching (`/pool`) and route optimisation (`/optimize`), login required |
| payments | `/payments` | Stripe payment intents, confirm, history and refunds (test mode) |
| ratings | `/ratings` | Ratings between riders and drivers |
| notifications | `/notifications` | In-app notifications |
| safety | `/safety` | SOS alerts and safety contacts |
| promo | `/promo` | Promo codes |
| algorithm | `/algorithm` | Demo endpoints for the visualiser, no login needed |
| admin | `/admin` | Stats, rides, users, driver verification, revenue and heatmap analytics, promo codes |

Data is stored in Supabase (Postgres). The table definitions are in [`backend/README.md`](backend/README.md).

### Run the backend

You need Python 3.11 and a Supabase project. A Stripe test key is optional; without it only the payment endpoints fail.

```bash
cd backend
python -m venv venv
source venv/bin/activate      # on Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env          # then fill in your Supabase and Stripe values
uvicorn main:app --reload --port 8000
```

The API docs are then at http://localhost:8000/docs. The `/algorithm` endpoints work without Supabase, so you can try the algorithms straight away.

## Web app (React + TypeScript + Vite + Tailwind)

The web app has separate views for riders, drivers and admins, protected by role, plus the algorithm visualiser at `/algorithm`. The visualiser calls the backend's `/algorithm` endpoints and shows Dijkstra, greedy matching and the bitmask DP step by step. Maps use Leaflet and charts use Recharts.

### Run the web app

Create `web/.env` with:

```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_API_URL=http://localhost:8000
```

Then:

```bash
cd web
npm install
npm run dev
```

Open http://localhost:5173. Run `npm run build` for a production build.

## Mobile app (Flutter)

The Flutter app has five tabs: Home, Rider, Driver, Admin and Algo. The Algo tab shows Dijkstra on a 4 by 4 grid graph and the bitmask DP demo from the backend.

It is an earlier version than the web app, so a few things are out of date:

- The Rider and Admin tabs call `GET /rides/`, `POST /rides/` and `POST /matching/reset`, which the current backend does not have.
- The numbers on the Home screen (total rides, CO₂ saved and so on) are fixed placeholder values, not real data.
- The backend address is hardcoded in `lib/services/api_service.dart`.

### Run the Flutter app

```bash
cd ridepool_app
flutter pub get
flutter run
```

Before running, set `baseUrl` in `lib/services/api_service.dart` to your backend. On the Android emulator, your computer's localhost is `http://10.0.2.2:8000`.

## Deployment

Both deployments are offline now. The setup is still in the repo:

- **Backend on Railway with Docker.** `backend/railway.toml` tells Railway to build `backend/Dockerfile` (Python 3.11 slim, runs uvicorn on `$PORT`) and health check `/`. A `Procfile` and `nixpacks.toml` are there too, for deploying without Docker. Set the variables from `.env.example` in Railway.
- **Web on Vercel.** `web/vercel.json` sends every path to `index.html`, so React Router handles the pages. Set the three `VITE_` variables in Vercel.

## Author

Haider Mushtaq, BS Artificial Intelligence, COMSATS University Islamabad, Wah Campus.
