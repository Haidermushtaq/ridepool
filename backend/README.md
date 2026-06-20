# Dynamic Ride Pooling — Backend API

FastAPI backend for the DAA semester project. Implements Dijkstra shortest path, greedy pool matching, and bitmask DP route optimization.

## Setup

### 1. Install dependencies
```bash
pip install -r requirements.txt
```

### 2. Configure environment
```bash
cp .env.example .env
# Fill in your Supabase and Stripe credentials
```

Required variables:
| Variable | Description |
|---|---|
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_ANON_KEY` | Supabase anon/public key |
| `SUPABASE_SERVICE_KEY` | Supabase service role key (server-side only) |
| `SUPABASE_JWT_SECRET` | JWT secret from Supabase dashboard → Settings → API |
| `STRIPE_SECRET_KEY` | Stripe test secret key (`sk_test_...`) |

### 3. Run locally
```bash
uvicorn main:app --reload --port 8000
# Windows: py -m uvicorn main:app --reload --port 8000
```

API docs: http://localhost:8000/docs

## Supabase Schema

Create these tables in your Supabase project (SQL editor):

```sql
-- profiles (extends auth.users)
create table profiles (
  id uuid references auth.users primary key,
  email text, full_name text, phone text,
  role text default 'passenger',
  rating float default 5.0, total_trips int default 0,
  avatar_url text, verified bool default false,
  created_at timestamptz default now()
);

-- drivers
create table drivers (
  id uuid references profiles primary key,
  is_online bool default false,
  current_lat float, current_lng float, bearing float default 0,
  vehicle text, plate text, verified bool default false
);

-- rides
create table rides (
  id uuid primary key default gen_random_uuid(),
  passenger_id uuid references profiles,
  driver_id uuid references profiles,
  pickup_lat float, pickup_lng float,
  dropoff_lat float, dropoff_lng float,
  pickup_address text, dropoff_address text,
  ride_type text default 'solo',
  status text default 'searching',
  fare float, distance_km float, duration_min float,
  passenger_rating float,
  scheduled_at timestamptz, started_at timestamptz, completed_at timestamptz,
  notes text, created_at timestamptz default now()
);

-- driver_earnings
create table driver_earnings (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid references profiles,
  ride_id uuid references rides,
  amount float, platform_fee float,
  created_at timestamptz default now()
);

-- ratings
create table ratings (
  id uuid primary key default gen_random_uuid(),
  ride_id uuid references rides,
  rater_id uuid references profiles,
  ratee_id uuid references profiles,
  rating float, comment text,
  created_at timestamptz default now()
);

-- payments
create table payments (
  id uuid primary key default gen_random_uuid(),
  ride_id uuid references rides,
  user_id uuid references profiles,
  amount float, currency text default 'pkr',
  stripe_payment_intent_id text, status text default 'pending',
  created_at timestamptz default now()
);

-- notifications
create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles,
  title text, body text, type text,
  read bool default false,
  created_at timestamptz default now()
);

-- push_tokens
create table push_tokens (
  user_id uuid references profiles,
  token text, platform text,
  primary key (user_id, token)
);

-- safety
create table sos_alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles,
  ride_id uuid references rides,
  lat float, lng float, message text, status text default 'active',
  created_at timestamptz default now()
);
create table safety_contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles,
  name text, phone text, relationship text
);

-- saved places
create table saved_places (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles,
  label text, address text, lat float, lng float
);

-- promo codes
create table promo_codes (
  id uuid primary key default gen_random_uuid(),
  code text unique, discount_percent float,
  max_uses int default 100, uses int default 0,
  ride_type text, expires_at timestamptz,
  created_at timestamptz default now()
);
```

## Deploy to Railway

```bash
railway login
railway init
railway up
```

Set all `.env` variables in Railway → Variables.

## Algorithm Endpoints (no auth)

| Endpoint | Description |
|---|---|
| `GET /algorithm/demo-graph` | Pakistani city graph (15 nodes, 23 edges) |
| `POST /algorithm/dijkstra` | Dijkstra with full step log |
| `POST /algorithm/matching-demo` | Greedy pool matching on 5 mock requests |
| `POST /algorithm/route-optimize` | Bitmask DP on mock stops |
