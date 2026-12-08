# Guide 3: Architecture and Viva Preparation

## 1. Overview

SwiftParcel replaces a phone + spreadsheet courier process:
- **Customers** register, book parcels (with an instant price) and track or cancel them.
- **Agents** move parcels forward (booked → in-transit → out-for-delivery → delivered) and open or close hubs.
- Hot read data (the hub list) is cached in memory. Slow side work (the SMS) runs in the background so the API stays fast.

## 2. Architecture

```
┌──────────────────────── Browser (React + Vite) ────────────────────────┐
│ main.jsx → BrowserRouter → AuthProvider → App (Routes)                 │
│   /            LoginPage                                               │
│   /book        ProtectedRoute → BookParcelPage                         │
│   /my-parcels  ProtectedRoute → MyParcelsPage → ParcelCard × n         │
│   /agent       ProtectedRoute(role=agent) → Suspense → lazy AgentPanel │
│ services/api.js (Axios, baseURL = VITE_API_URL + /api/v1)              │
└───────────────────────────────┬────────────────────────────────────────┘
                                │ HTTPS JSON, Authorization: Bearer <JWT>
┌───────────────────────────────▼──────── Express (server.js) ───────────┐
│ cors → requestLogger → express.json() → routers → notFound → errorHandler
│ /auth    register, login                     (authController)          │
│ /hubs    GET (node-cache) | PATCH (authGuard, authorize('agent'))      │
│ /parcels authGuard → authorize(...) → validateParcel → parcelController│
│              │ emit('parcel-booked')                                   │
│              ▼                                                         │
│ events/parcelEvents.js (EventEmitter) → listeners/notificationListener │
└───────────────────────────────┬────────────────────────────────────────┘
                                │ Mongoose
                      ┌─────────▼─────────┐
                      │ MongoDB           │ customers, hubs, parcels
                      └───────────────────┘
```

## 3. Request-response flow: booking a parcel

1. The user fills in the controlled form. The estimate is recomputed on every render from state.
2. `bookParcel(data, token)` → `POST /api/v1/parcels` with the `Authorization: Bearer` header.
3. `requestLogger` starts a timer and attaches `res.on('finish')`.
4. `express.json()` parses the body.
5. `authGuard` verifies the JWT and sets `req.user = { id, role }` (else 401).
6. `authorize('customer')` checks the role (else 403).
7. `validateParcel` checks city, weight and service (else 400, **no DB query**).
8. `createParcel`: find the hub (400 if missing/closed) → compute the charge → generate the tracking ID → `Parcel.create` → `emit('parcel-booked')` → `201`.
9. The listener defers the SMS with `setImmediate`. The 2 s delay runs after the response is sent.
10. On `finish`, the logger prints `POST /api/v1/parcels 201 12.3 ms`. Two seconds later it prints `[NOTIFY] done`.
11. Any thrown error (CastError, ValidationError…) goes to `errorHandler`. Express 5 forwards rejected promises from async handlers automatically.

## 4. Frontend structure

| Path | Responsibility |
|---|---|
| `context/AuthContext.jsx` | `{ customer, token, role }`, `login()`, `logout()`, persisted in localStorage, expired JWT discarded |
| `services/api.js` | One Axios instance plus one function per endpoint; `getErrorMessage()` |
| `utils/parcel.js` | `calculateCharge`, `STATUS_FLOW`, labels, formatters |
| `components/ParcelCard.jsx` | Presentational card: badge colour map, EXPRESS tag, Cancel button, progress bar |
| `components/ProtectedRoute.jsx` | Token and optional role guard |
| `components/NavBar.jsx` | `Link`-based navigation per role, logout |
| `components/ConfirmDialog.jsx`, `Alert`, `Loader`, `EmptyState` | UI feedback |
| `pages/*` | LoginPage (login/register), BookParcelPage, MyParcelsPage, AgentPanel (lazy), NotFoundPage |

## 5. Backend structure

| Path | Responsibility |
|---|---|
| `server.js` | Loads env, middleware order, routes, registers the listener, connects the DB, listens |
| `config/db.js` | `mongoose.connect(MONGO_URI)` |
| `models/` | Customer, Hub, Parcel schemas + validation + index |
| `middleware/` | requestLogger, authGuard, authorize, validateParcel, notFound, errorHandler |
| `controllers/` | Business logic per resource |
| `routes/` | URL + HTTP method → middleware chain → controller |
| `utils/cache.js` | Shared `NodeCache` (TTL 60 s), key `hubs:all` |
| `utils/charge.js` | Charge rule |
| `events/parcelEvents.js` | `class ParcelEvents extends EventEmitter`, single exported instance |
| `listeners/notificationListener.js` | Simulated 2 s SMS, try/catch |
| `seed.js` | Hubs + agent/customer demo accounts |

## 6. Database schema

| Collection | Fields | Rules |
|---|---|---|
| customers | name, email, password, phone, role, timestamps | email unique + lowercase + match; password `select:false`; phone 10 digits; role enum, default customer |
| hubs | name, city, pincode, isOperational, timestamps | pincode `/^[0-9]{6}$/`; isOperational default true |
| parcels | trackingId, customerId→Customer, originHubId→Hub, destinationCity, weightKg, serviceType, charge, status, timestamps | trackingId unique; weight 0.1–30; serviceType enum (default standard); charge ≥ 0; status enum (default booked); index `{customerId:1, createdAt:-1}` |

## 7. API endpoints

| Method | Endpoint | Access | Success | Errors |
|---|---|---|---|---|
| POST | /api/v1/auth/register | Public | 201 | 400, 409 |
| POST | /api/v1/auth/login | Public | 200 | 400, 401 |
| GET | /api/v1/hubs | Public | 200 + X-Cache | n/a |
| PATCH | /api/v1/hubs/:id | Agent | 200 | 400, 401, 403, 404 |
| POST | /api/v1/parcels | Customer | 201 | 400, 401, 403 |
| GET | /api/v1/parcels/my | Customer | 200 | 401, 403 |
| PATCH | /api/v1/parcels/:id/cancel | Owner | 200 | 400, 401, 403, 404, 409 |
| PATCH | /api/v1/parcels/:id/status | Agent | 200 | 400, 401, 403, 404, 409 |
| GET | /api/v1/parcels | Agent (extra) | 200 | 401, 403 |
| GET | /api/v1/health | Public (extra) | 200 | n/a |

## 8. Important functions

- **`authGuard`** splits `Bearer <token>`, calls `jwt.verify` with `JWT_SECRET` and copies `id`/`role` to `req.user`. An expired or tampered token throws, and we answer 401.
- **`authorize(...roles)`** is a function that *returns* middleware (a closure over `roles`), so the same code serves any role list.
- **`createParcel`** never trusts the client's charge: it computes it from weight and service with `calculateCharge`.
- **`updateParcelStatus`** compares indexes in `STATUS_FLOW`. Only `newIndex === currentIndex + 1` passes. It writes with `findOneAndUpdate({ _id, status: oldStatus })`: if another agent changed the parcel meanwhile, the filter does not match → 409. This fixes the scenario's "agents overwrite each other's updates".
- **`getHubs`** checks the cache first (HIT), else queries Mongo, then `cache.set` (MISS). **`toggleHub`** calls `cache.del('hubs:all')`.
- **`errorHandler`** has 4 parameters, which is how Express recognises it. It maps `ValidationError`, `CastError`, code `11000` and JSON parse errors. Anything else → 500 with a generic message (logged server-side).
- **BookParcelPage estimate**: `const estimate = …` in the component body. It is derived state, so storing it with useState would duplicate data and risk it going out of sync.

## 9. Technology choices

| Tech | Why |
|---|---|
| React + Vite | Fast dev server, ES-module build with automatic code splitting for `import()` |
| React Router 7 | Declarative routes, `Navigate` for redirects, `Link` for no-reload navigation |
| Context API | Small global state (auth only), so no Redux/Zustand needed |
| Axios | Simple per-request headers, JSON by default, error object exposes `response.status` |
| Tailwind CSS 4 + Lucide | Consistent design tokens and icons without writing much CSS |
| Express 5 | Minimal; async errors forwarded to the error handler automatically |
| Mongoose | Schema validation, refs + populate, indexes |
| bcryptjs | bcrypt algorithm in pure JS (no native build on Windows); salt rounds 10 |
| jsonwebtoken | Stateless auth; any server instance can verify the token |
| node-cache | In-process key/value store with TTL |
| EventEmitter | Built-in pub/sub to decouple booking from notification |

## 10. Viva questions (short answers)

1. **Why is the estimated charge not stored in state?** It can be computed from `weightKg` and `serviceType`. Derived values belong in render, which avoids out-of-sync state and extra re-renders.
2. **How does `ProtectedRoute` work?** It reads `token` and `role` from context. Without a token it renders `<Navigate to="/">`. If the role doesn't match, it renders `<Navigate to="/my-parcels">`. Otherwise it renders its children.
3. **What does `React.lazy` do?** It takes a function returning `import()`. Vite turns that dynamic import into a separate chunk. `Suspense` shows the fallback while the chunk downloads.
4. **Why put `Suspense` inside `ProtectedRoute`?** The role check runs first, so a customer never downloads the agent chunk.
5. **Why `finally` for loading?** It runs on both success and failure, so the spinner always stops.
6. **What is the `ignore` flag in useEffect?** A cleanup guard: if the component unmounts (or StrictMode re-runs the effect), we don't set state from a stale request.
7. **How is the cancelled parcel updated without a re-fetch?** `setParcels(current => current.map(p => p._id === updated._id ? updated : p))`.
8. **Why `res.on('finish')` in the logger?** The status code is only final after the handler sends the response. `finish` fires then.
9. **Why must `express.json()` come before routers, and the error handler last?** Routers need `req.body`. Error middleware only receives errors from middleware registered *before* it.
10. **What's in the JWT and why 1h?** `{ id, role, iat, exp }`. It is signed, not encrypted, so it holds no secrets. The short expiry limits damage if the token leaks.
11. **How do you stop someone registering as an agent?** The controller ignores `req.body.role` and always sets `'customer'`. Agents are created directly in MongoDB (`seed.js`).
12. **What does `select: false` do?** Queries leave out `password` unless you call `.select('+password')`. We do that only in login, to compare.
13. **bcrypt `hash` vs `compare`?** `hash` salts and hashes (cost 10). `compare` re-hashes the attempt using the salt stored in the hash.
14. **What does the compound index help?** `find({customerId}).sort({createdAt:-1})` is served straight from the index, with no collection scan and no in-memory sort.
15. **What does `populate('originHubId', 'name city')` do?** It replaces the ObjectId with the hub document, keeping only those fields (a second query behind the scenes).
16. **Duplicate email → 409 how?** The unique index makes MongoDB throw error code 11000. `errorHandler` maps it to 409.
17. **CastError?** `findById('abc')` cannot cast `'abc'` to an ObjectId. Mongoose throws `CastError`, which we map to 400.
18. **Why is the status update forward-only, and how?** It is a business rule. We compare positions in the `STATUS_FLOW` array and accept only +1.
19. **What if two agents update at once?** A conditional update filtered on the old status. The second one matches nothing → 409 instead of silently overwriting.
20. **Why does the response not wait for the SMS?** `emit` calls listeners synchronously, but our listener only schedules work with `setImmediate`, and the async function is never awaited by the controller. `res.json` runs immediately.
21. **What if the listener throws?** The try/catch inside `sendBookingSms` logs it. We also register an `'error'` listener on the emitter, because an unhandled `'error'` event crashes Node.
22. **X-Cache HIT vs MISS?** HIT = served from node-cache memory. MISS = read from MongoDB, then cached for 60 s.
23. **When is the cache stale?** At most 60 s after a direct DB edit. API edits (`PATCH /hubs/:id`) delete the key immediately.
24. **Richardson level?** Level 2: resource URIs + proper HTTP verbs + status codes. It is not Level 3 because responses contain no hypermedia links.
25. **What breaks with 3 instances?** See the README scaling section: per-instance caches go stale and in-process events don't survive or share. Use Redis + a message queue and keep the instances stateless.

## 11. Demonstration sequence (about 6 minutes)

1. Problem statement + the architecture diagram above (30 s).
2. Show the folder structure in VS Code: backend layers, frontend components/pages.
3. Backend terminal running → register a customer in the UI (role forced to customer).
4. BookParcel: type a weight and watch the live estimate. Book a 2 kg express parcel → tracking ID, ₹135.
5. Backend terminal: the POST log line appears **before** `[NOTIFY] done`.
6. MyParcels: badges, EXPRESS tag, filter dropdown, cancel with confirmation (no re-fetch).
7. Log out → open /my-parcels → redirected to /.
8. Log in as the agent → Agent Panel chunk loads (Network tab, Slow 3G) → move a parcel forward → toggle a hub (X-Cache badge goes MISS).
9. Postman: X-Cache MISS → HIT, 409 duplicate email, 400 validation, 403 non-owner cancel.
10. Compass: parcel document, hashed password, indexes tab.
11. README: bundle table, timing table, Richardson level, scaling answer. GitHub commit history.
