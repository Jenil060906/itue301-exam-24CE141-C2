# SwiftParcel: Courier Booking & Tracking System

ITUE301 Advanced Web Development Frameworks · Open-Book Practical Examination · **Set A** · Roll No. 24CE141

Customers book and track parcels, delivery agents move parcels through a forward-only status flow, and the hub list is served from an in-memory cache. Booking notifications run in the background through a Node.js `EventEmitter`.

**Stack:** React 19 (Vite) · React Router 7 · Axios · Tailwind CSS 4 · Express 5 · MongoDB + Mongoose 9 · jsonwebtoken · bcryptjs · node-cache · Node.js `events`

```
.
├── backend/            Express REST API (node server.js / npm start)
│   ├── config/         db.js (Mongoose connection)
│   ├── controllers/    auth, hub, parcel business logic
│   ├── events/         parcelEvents.js (custom EventEmitter, single instance)
│   ├── listeners/      notificationListener.js (simulated 2 s SMS)
│   ├── middleware/     requestLogger, authGuard, authorize, validateParcel, notFound, errorHandler
│   ├── models/         Customer, Hub, Parcel
│   ├── routes/         /api/v1/auth, /api/v1/hubs, /api/v1/parcels
│   ├── utils/          cache.js (node-cache), charge.js
│   ├── seed.js         hubs + demo agent/customer
│   └── server.js
├── frontend/           React + Vite SPA
│   └── src/
│       ├── components/ NavBar, ProtectedRoute, ParcelCard, ConfirmDialog, Alert, Loader, EmptyState
│       ├── context/    AuthContext
│       ├── pages/      LoginPage, BookParcelPage, MyParcelsPage, AgentPanel (lazy), NotFoundPage
│       ├── services/   api.js (Axios)
│       └── utils/      parcel.js (charge rule, status flow)
└── docs/               setup guide, requirements mapping, viva guide, Postman collection, build evidence
```

## Run locally

Prerequisites: Node.js 20+ and MongoDB (local Community Server or Atlas).

### 1. MongoDB setup
- **Local:** install MongoDB Community Server (as a Windows service) and use `mongodb://127.0.0.1:27017/swiftparcel`.
- **Atlas:** create a free cluster, add a database user, allow your IP under Network Access and copy the `mongodb+srv://…/swiftparcel` URI.

### 2. Backend
```powershell
cd backend
npm install
Copy-Item .env.example .env      # then set MONGO_URI, JWT_SECRET, PORT, CLIENT_URL
npm run seed                     # 4 hubs (Surat is not operational) + demo accounts
npm start                        # or: node server.js   ->  http://localhost:5000/api/v1
```

### 3. Frontend
```powershell
cd frontend
npm install
Copy-Item .env.example .env      # VITE_API_URL=http://localhost:5000
npm run dev                      # http://localhost:5173
```

| Demo account | Email | Password |
|---|---|---|
| Delivery agent (created directly in MongoDB by `seed.js`) | agent@swiftparcel.com | Agent@123 |
| Customer | customer@swiftparcel.com | Customer@123 |

New customers can register from the login page. The register endpoint always stores `role: 'customer'`, whatever role the client sends.

Detailed setup, Postman testing and troubleshooting: [docs/01-setup-and-testing.md](docs/01-setup-and-testing.md). Requirement mapping: [docs/02-requirements-mapping.md](docs/02-requirements-mapping.md). Architecture & viva notes: [docs/03-architecture-and-viva.md](docs/03-architecture-and-viva.md). Postman collection: [docs/SwiftParcel.postman_collection.json](docs/SwiftParcel.postman_collection.json).

## REST API (`/api/v1`)

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Public | Register a customer (bcrypt hash, role always `customer`) |
| POST | `/auth/login` | Public | Verify password, issue JWT `{ id, role }` valid for 1 h |
| GET | `/hubs` | Public | List hubs (node-cache, 60 s TTL, `X-Cache: HIT/MISS`) |
| PATCH | `/hubs/:id` | Agent | Toggle `isOperational`, invalidates the cache |
| POST | `/parcels` | Customer | Book a parcel (server-side charge + tracking ID) |
| GET | `/parcels/my` | Customer | Logged-in customer's parcels, newest first, hub populated |
| PATCH | `/parcels/:id/cancel` | Owner only | Cancel own parcel while `booked` (403 if not owner) |
| PATCH | `/parcels/:id/status` | Agent | Move to the next status only |
| GET | `/parcels` | Agent | All parcels for the Agent Panel (extra) |
| GET | `/health` | Public | Health check incl. DB state (extra) |

Middleware order in `server.js`: `cors → requestLogger → express.json() → routers → notFound (404) → errorHandler`. Errors are always `{ "success": false, "message": "…" }` with no stack trace. `ValidationError` → 400 with an `errors` list, duplicate key `11000` → 409, `CastError` → 400.

### Richardson Maturity Model: Level 2
The API exposes separate resources (`/hubs`, `/parcels`, `/parcels/:id/cancel`) and uses the HTTP verbs GET/POST/PATCH with meaningful status codes (200, 201, 400, 401, 403, 404, 409, 500).
It does not reach Level 3 because responses contain no hypermedia (HATEOAS) links to the next possible actions.

## Performance evidence

### Task 2: Bundle size before/after lazy loading (`npm run build`, Vite 8.4.2)

| Build | Main JS bundle (`index-*.js`) | gzip | AgentPanel chunk |
|---|---|---|---|
| Before: `AgentPanel` imported eagerly | 361.38 kB | 116.56 kB | (inside main bundle) |
| After: `React.lazy(() => import('./pages/AgentPanel'))` | 356.87 kB | 116.19 kB | `AgentPanel-*.js` 6.71 kB (gzip 2.55 kB) |

Full build logs: [docs/evidence/build-before-lazy.txt](docs/evidence/build-before-lazy.txt) and [docs/evidence/build-after-lazy.txt](docs/evidence/build-after-lazy.txt). The saving is small because AgentPanel itself is small and shares React, Router, Axios and ParcelCard with the main bundle. The main benefit is that customers never download agent code. Under Slow 3G in DevTools, `AgentPanel-*.js` is requested only when an agent opens `/agent`.

### Task 5(b): `GET /api/v1/hubs` response times

Each MISS was forced by an agent `PATCH /api/v1/hubs/:id` (which runs `cache.del('hubs:all')`), followed by two GETs. Local MongoDB 8.2.6, 4 hubs.

| Run | MISS (MongoDB) ms | HIT (node-cache) ms |
|---|---|---|
| 1 | 4.30 | 3.14 |
| 2 | 4.68 | 4.06 |
| 3 | 4.34 | 3.15 |
| **Average** | **4.44** | **3.45** |

> Measured with a Node.js `fetch` script on localhost. Replace these with your Postman response times (see [Guide 1 §7](docs/01-setup-and-testing.md#7-capturing-the-report-evidence)).

HIT responses were about 22% faster on average because they skip the MongoDB round trip. With only 4 hubs on a local database the absolute gap is about 1 ms, but it grows with collection size, network latency to Atlas and load at peak hours.

### Task 5(c): Background notification does not block the response

Backend console while booking a parcel: the request is logged as finished (201 in 3.21 ms) and the simulated SMS completes 2 s later.

```
[2026-12-08T08:59:43.975Z] POST /api/v1/parcels 201 3.21 ms
[NOTIFY] start 2026-12-08T08:59:43.975Z -> alice…@test.com | SP17967203839737414 to Rajkot
[NOTIFY] done  2026-12-08T08:59:45.990Z -> SMS sent for SP17967203839737414
```

`parcelEvents.emit('parcel-booked', …)` calls the listener synchronously, but the listener only schedules `sendBookingSms()` with `setImmediate` and never awaits it. The controller therefore reaches `res.status(201).json(...)` immediately.

## Task 5(d): Scaling analysis (3 instances behind a load balancer)

`node-cache` lives inside each process, so the 3 instances hold 3 separate copies. A `PATCH /hubs/:id` handled by instance A deletes only A's key, while B and C keep serving the stale hub list (HIT) for up to 60 s. The in-process `EventEmitter` only reaches listeners in the same process: events cannot be shared or load-balanced, and a notification in flight is lost if that instance crashes or restarts, with no retry. I would replace node-cache with a shared **Redis** cache (one `hubs:all` key, so a single `DEL` is visible to every instance) and the EventEmitter with a durable **message queue** (e.g. RabbitMQ, BullMQ on Redis, or AWS SQS) consumed by a separate notification worker. This keeps every API instance **stateless**: shared state lives in MongoDB, Redis and the queue, and JWT auth needs no server session, so the load balancer can send any request to any instance and instances can be added or removed freely.

## Security notes
- Passwords are hashed with bcrypt (cost 10). The `password` field has `select: false` and is never returned.
- Secrets come from `.env`; only `.env.example` is committed.
- The charge is always computed on the server, and client-sent `charge`/`role` values are ignored.
- Parcel status updates use a conditional write (`findOneAndUpdate` filtered on the current status), so two agents cannot silently overwrite each other (the second gets 409).
