# 🚗 Dynamic Ride Pooling Optimization
### DAA Semester Project — Full Structure Guide
**Vibe-coded | Web + App | FA23-BAI-044 — Haider Mushtaq**

---

## 📌 Project Overview

**Problem Statement:**
Optimize ride-sharing by dynamically grouping passengers with similar routes in real-time, minimizing total travel distance and wait time using graph-based algorithms.

**Core DAA Concepts Demonstrated:**
- Dijkstra's Algorithm (shortest path routing)
- Greedy Algorithm (nearest pickup matching)
- Graph Theory (road network as weighted graph)
- Dynamic Programming (multi-stop route optimization)
- Priority Queue / Min-Heap (ride request scheduling)

---

## 🛠️ Vibe-Coding Tools & Stack

> Everything built using AI-assisted tools — no coding from scratch.

### Frontend (Web)
| Tool | Purpose |
|------|---------|
| **Bolt.new** | Scaffold entire React web app via prompts |
| **v0.dev** (Vercel) | Generate UI components (dashboards, maps, cards) |
| **Cursor AI** | Edit and refine generated code |
| **Tailwind CSS** | Styling (auto-applied by Bolt/v0) |
| **shadcn/ui** | Ready-made UI component library |

### Frontend (Mobile App)
| Tool | Purpose |
|------|---------|
| **Expo + React Native** | Cross-platform mobile app |
| **Claude / ChatGPT** | Generate screens and logic via prompts |
| **Cursor AI** | Refine Expo components |
| **NativeWind** | Tailwind for React Native |

### Backend
| Tool | Purpose |
|------|---------|
| **Supabase** | Database (PostgreSQL) + Auth + Realtime |
| **FastAPI (Python)** | Algorithm endpoints (Dijkstra, matching) |
| **Railway** | Deploy FastAPI backend |

### Mapping & Visualization
| Tool | Purpose |
|------|---------|
| **Leaflet.js** | Interactive map (web) |
| **React Leaflet** | React wrapper for Leaflet |
| **OpenStreetMap** | Free map tiles (no API key needed) |
| **react-native-maps** | Map in mobile app |

### Algorithm Visualization
| Tool | Purpose |
|------|---------|
| **D3.js** | Graph/algorithm step-by-step visualization |
| **Claude Artifacts** | Quick algorithm demos and visualizations |

### Deployment
| Tool | Purpose |
|------|---------|
| **Vercel** | Web frontend deployment |
| **Railway** | FastAPI backend deployment |
| **Expo Go** | Mobile app testing |
| **Expo EAS** | Mobile app build/distribution |

---

## 🗂️ Project Folder Structure

```
dynamic-ride-pooling/
│
├── web/                          # React Web App (Bolt.new generated)
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Map/
│   │   │   │   ├── RideMap.jsx           # Leaflet map with markers
│   │   │   │   ├── RoutePolyline.jsx      # Draw optimized routes
│   │   │   │   └── DriverMarker.jsx       # Driver location marker
│   │   │   ├── Dashboard/
│   │   │   │   ├── StatsCard.jsx          # Rides, savings, distance
│   │   │   │   ├── AlgorithmPanel.jsx     # Show algorithm steps
│   │   │   │   └── RideQueue.jsx          # Pending requests list
│   │   │   ├── Rider/
│   │   │   │   ├── BookRide.jsx           # Ride booking form
│   │   │   │   └── RideStatus.jsx         # Track current ride
│   │   │   └── Driver/
│   │   │       ├── DriverDashboard.jsx    # Current route + passengers
│   │   │       └── PassengerList.jsx      # Pooled passengers
│   │   ├── pages/
│   │   │   ├── Home.jsx                   # Landing page
│   │   │   ├── RiderView.jsx              # Rider interface
│   │   │   ├── DriverView.jsx             # Driver interface
│   │   │   ├── AdminDashboard.jsx         # System overview
│   │   │   └── AlgorithmVisualizer.jsx    # DAA demo page
│   │   ├── hooks/
│   │   │   ├── useRideMatching.js         # Matching logic hook
│   │   │   └── useRealtime.js             # Supabase realtime hook
│   │   ├── services/
│   │   │   ├── api.js                     # FastAPI calls
│   │   │   ├── supabase.js                # Supabase client
│   │   │   └── mapUtils.js                # Coordinate helpers
│   │   ├── store/
│   │   │   └── rideStore.js               # Zustand state management
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
│
├── app/                          # React Native / Expo App
│   ├── app/
│   │   ├── (tabs)/
│   │   │   ├── index.jsx                  # Home / Book Ride
│   │   │   ├── track.jsx                  # Track ride screen
│   │   │   └── profile.jsx                # User profile
│   │   ├── driver/
│   │   │   ├── dashboard.jsx              # Driver home
│   │   │   └── navigation.jsx             # Turn-by-turn view
│   │   └── _layout.jsx
│   ├── components/
│   │   ├── RideCard.jsx
│   │   ├── MapView.jsx
│   │   └── PoolBadge.jsx
│   ├── services/
│   │   └── api.js
│   └── package.json
│
├── backend/                      # FastAPI Python Backend
│   ├── main.py                   # FastAPI app entry
│   ├── routers/
│   │   ├── rides.py               # Ride CRUD endpoints
│   │   ├── matching.py            # Pool matching endpoint
│   │   └── algorithm.py           # Algorithm visualization data
│   ├── algorithms/
│   │   ├── dijkstra.py            # Dijkstra's shortest path
│   │   ├── greedy_match.py        # Greedy passenger matching
│   │   ├── dp_optimizer.py        # DP multi-stop optimizer
│   │   └── graph_builder.py       # Build road graph from coords
│   ├── models/
│   │   ├── ride.py                # Ride data model
│   │   └── driver.py              # Driver data model
│   ├── requirements.txt
│   └── Dockerfile
│
└── README.md
```

---

## 🌐 Web App — Pages & Features

### 1. 🏠 Home / Landing Page
- Hero section: "Smart Rides, Shared Routes"
- How it works (3 steps: Book → Match → Ride)
- Live stats (rides today, CO2 saved, avg wait time)
- CTA buttons: "Book as Rider" / "Drive with Us"

**Vibe-code prompt for Bolt.new:**
> *"Create a modern dark-themed landing page for a ride pooling app called RidePool. Include a hero section with animated background, stats counter section, and how-it-works steps. Use Tailwind CSS."*

---

### 2. 🗺️ Rider View
- **Pickup & Drop-off Input** — address search fields
- **Live Map** — show available drivers nearby (Leaflet)
- **Pool Match Panel** — shows matched co-riders
- **Fare Estimate** — calculated from algorithm
- **Book Button** — sends request to backend
- **Ride Status Tracker** — driver on the way → arrived → in ride → completed

---

### 3. 🚗 Driver View
- **Status Toggle** — Online / Offline
- **Current Route Map** — optimized multi-stop route
- **Passenger Queue** — list of pooled riders with pickup order
- **Navigation Panel** — next stop, distance, ETA
- **Earnings Summary** — today's trips and total

---

### 4. 📊 Admin Dashboard
- **System Map** — all active rides on one map
- **Algorithm Stats** — total distance saved, matches made
- **Live Request Queue** — incoming unmatched ride requests
- **Performance Charts** — rides per hour, avg pool size (recharts)
- **Algorithm Visualizer Link**

---

### 5. 🧠 Algorithm Visualizer Page *(DAA Showcase)*
- **Graph Display** (D3.js) — nodes = locations, edges = roads with weights
- **Step-by-Step Dijkstra** — animate shortest path calculation
- **Greedy Matching Demo** — show how riders are grouped
- **DP Route Table** — display optimal multi-stop route
- **Controls:** Play / Pause / Step / Reset / Speed slider

---

## 📱 Mobile App — Screens

| Screen | Description |
|--------|-------------|
| **Splash Screen** | Logo + loading animation |
| **Auth Screen** | Login / Sign up (Supabase Auth) |
| **Home (Rider)** | Map + Book Ride button |
| **Booking Form** | Pickup, drop-off, seat count |
| **Matching Screen** | "Finding your pool..." animation |
| **Ride Tracking** | Live driver location on map |
| **Ride Complete** | Rating + fare summary |
| **Driver Home** | Go online, view requests |
| **Driver Navigation** | Turn-by-turn with passenger stops |
| **Profile** | Ride history, settings |

---

## ⚙️ Backend — API Endpoints

### Rides
```
POST   /rides/request          → Create ride request
GET    /rides/{id}             → Get ride details
PATCH  /rides/{id}/status      → Update ride status
GET    /rides/active           → All active rides
```

### Matching (Core DAA Logic)
```
POST   /matching/pool          → Run greedy matching algorithm
GET    /matching/result/{id}   → Get match result
POST   /matching/optimize      → Run DP route optimizer
```

### Algorithm Data (for Visualizer)
```
POST   /algorithm/dijkstra     → Get step-by-step Dijkstra data
POST   /algorithm/graph        → Build graph from coordinates
GET    /algorithm/demo         → Pre-built demo graph + steps
```

### Drivers
```
POST   /drivers/status         → Toggle online/offline
GET    /drivers/nearby         → Get drivers near coordinates
PATCH  /drivers/location       → Update driver GPS position
```

---

## 🗄️ Database Schema (Supabase)

```sql
-- Users table
users (id, name, email, role: 'rider'|'driver', created_at)

-- Ride Requests
rides (
  id, rider_id, driver_id,
  pickup_lat, pickup_lng,
  dropoff_lat, dropoff_lng,
  status: 'pending'|'matched'|'active'|'completed',
  pool_group_id,
  fare, distance_km,
  created_at, completed_at
)

-- Pool Groups
pool_groups (
  id, driver_id,
  optimized_route JSONB,        -- array of stops in order
  total_distance_km,
  passengers_count,
  created_at
)

-- Drivers
drivers (
  id, user_id,
  current_lat, current_lng,
  is_online, vehicle_capacity,
  updated_at
)
```

---

## 🔁 Core Algorithm Flow

```
1. Rider submits request (pickup + dropoff coords)
        ↓
2. Build weighted graph (OpenStreetMap data or mock grid)
        ↓
3. Dijkstra → compute shortest path for each rider
        ↓
4. Greedy Matching → find riders within detour threshold
   - Sort pending requests by proximity (min-heap)
   - Group riders whose routes overlap > 60%
        ↓
5. DP Optimizer → find optimal visit order for pooled stops
   - Minimize: total_distance + max_individual_detour
        ↓
6. Return: optimized route array, estimated fares, ETAs
        ↓
7. Assign to available driver → push to realtime map
```

---

## 🎨 Design System

### Color Palette
```css
--primary:     #6C63FF   /* Purple — main brand */
--secondary:   #00D4AA   /* Teal — success/match */
--accent:      #FF6B6B   /* Red — alerts/cancel */
--bg-dark:     #0F0F1A   /* Dark background */
--bg-card:     #1A1A2E   /* Card background */
--text-main:   #FFFFFF
--text-muted:  #8888AA
```

### Typography
- **Headings:** `Space Grotesk` (bold, modern)
- **Body:** `Inter` (clean, readable)
- **Code/Data:** `JetBrains Mono`

### Component Style
- Dark theme throughout
- Rounded cards with subtle glow borders
- Map takes 60% of rider/driver screens
- Algorithm visualizer uses monospace + neon highlights

---

## 🚀 Development Phases

### Phase 1 — Scaffold (Day 1-2)
- [ ] Use Bolt.new to generate full React web app
- [ ] Use v0.dev to generate key UI components (Map view, Dashboard cards)
- [ ] Initialize Expo project for mobile
- [ ] Set up Supabase project (tables + auth)

### Phase 2 — Backend Algorithms (Day 3-4)
- [ ] Implement `dijkstra.py` with step logging
- [ ] Implement `greedy_match.py`
- [ ] Implement `dp_optimizer.py`
- [ ] Build FastAPI endpoints
- [ ] Test with Postman / Thunder Client

### Phase 3 — Integration (Day 5-6)
- [ ] Connect web frontend to FastAPI
- [ ] Connect Supabase realtime to map
- [ ] Connect mobile app to backend
- [ ] Live driver location updates

### Phase 4 — Algorithm Visualizer (Day 7)
- [ ] Build D3.js graph component
- [ ] Animate Dijkstra step-by-step
- [ ] Add DP table visualization
- [ ] Polish UI

### Phase 5 — Polish & Demo Prep (Day 8)
- [ ] Deploy web to Vercel
- [ ] Deploy backend to Railway
- [ ] Test on Expo Go
- [ ] Record demo video
- [ ] Prepare slides

---

## 🧾 Vibe-Coding Prompts Cheat Sheet

### Bolt.new — Full Web App
> *"Build a full React + Tailwind web app for a ride pooling system. Include: landing page, rider booking page with Leaflet map, driver dashboard, admin panel with charts, and an algorithm visualizer page. Dark theme. Use shadcn/ui components. Add React Router for navigation."*

### v0.dev — Specific Components
> *"Create a ride matching status card component showing: rider avatars, pickup/dropoff addresses, estimated fare, and a 'Pool Match Found' badge. Dark theme, use Tailwind."*

### Cursor AI — Algorithm Code
> *"Write a Python Dijkstra's algorithm that also returns each step taken (visited nodes, current distances) as a list so I can visualize it step by step in a frontend."*

### Claude — Mobile Screens
> *"Write a React Native Expo screen for booking a ride. It should have: a MapView showing current location, two TextInput fields for pickup and destination, a 'Find Pool' button, and use NativeWind for styling."*

---

## 📋 Final Deliverables Checklist

- [ ] Working web app deployed on Vercel
- [ ] Mobile app running on Expo Go
- [ ] FastAPI backend deployed on Railway
- [ ] Algorithm Visualizer showing Dijkstra step-by-step
- [ ] Live map with driver/rider markers
- [ ] Ride matching working end-to-end
- [ ] README with setup instructions
- [ ] Demo video (2-3 minutes)
- [ ] Presentation slides with algorithm explanation

---

## 📚 Resources

| Resource | Link |
|----------|------|
| Bolt.new | https://bolt.new |
| v0.dev | https://v0.dev |
| Supabase | https://supabase.com |
| Railway | https://railway.app |
| React Leaflet | https://react-leaflet.js.org |
| shadcn/ui | https://ui.shadcn.com |
| Expo Docs | https://docs.expo.dev |
| FastAPI Docs | https://fastapi.tiangolo.com |
| D3.js | https://d3js.org |

---

*Built with vibe-coding tools for DAA Semester Project | CIIT Wah Cantt*
