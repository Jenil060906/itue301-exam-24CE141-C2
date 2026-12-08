# Guide 2: Requirements Mapping and Submission Workflow

## 1. Mandatory requirements

| Requirement | Where | How to demonstrate |
|---|---|---|
| ≥ 3 pages + lazy Agent Panel | `frontend/src/pages/*`, `App.jsx` | Visit /, /book, /my-parcels, /agent |
| Protected /book and /my-parcels; /agent needs role agent | `components/ProtectedRoute.jsx`, `App.jsx` | Log out and open /book → redirected to /. As a customer, open /agent → redirected to /my-parcels |
| Reusable `ParcelCard` with props | `components/ParcelCard.jsx` | Used by MyParcelsPage and AgentPanel |
| Global auth state | `context/AuthContext.jsx` (useState + useContext) | NavBar shows the name/role; logout clears it |
| ≥ 8 REST endpoints at /api/v1 | `backend/routes/*` (8 required + `GET /parcels` + `GET /health`) | Postman collection |
| JWT + bcrypt | `controllers/authController.js` | Login response token; hashed `password` in Compass |
| authGuard, authorize(role), global requestLogger | `backend/middleware/*`, `server.js` | Terminal log lines; 401/403 tests |
| Schemas with required/unique/enum/min/max/match | `backend/models/*` | weight 45 → 400, bad pincode, bad email |
| React.lazy + Suspense, separate chunk | `App.jsx`, `docs/evidence/build-after-lazy.txt` | `npm run build` lists `AgentPanel-*.js` |
| node-cache + EventEmitter with measurements | `utils/cache.js`, `events/`, `listeners/` | X-Cache header, console ordering |
| Axios API calls + loading state | `services/api.js`, pages | Spinner "Loading your parcels…" |

## 2. Task-by-task mapping

### Task 1: React components, routing, state
| Sub-requirement | File / function |
|---|---|
| Vite React app, `/components` + `/pages` | `frontend/` |
| ParcelCard props `trackingId, destinationCity, weightKg, serviceType, status, charge, onCancel` | `ParcelCard.jsx` |
| Status pill via colour-map object | `STATUS_COLORS` in `ParcelCard.jsx` (blue / orange / purple / green / grey) |
| EXPRESS tag only for express | `{serviceType === 'express' && …}` |
| Cancel only when booked → `onCancel(trackingId)` | footer of `ParcelCard.jsx` |
| Routes `/`, `/book`, `/my-parcels`, `/agent` | `App.jsx` |
| NavBar with `Link` (no reload) | `NavBar.jsx` |
| AuthContext `{ customer, token, role }` + `login()` / `logout()` | `AuthContext.jsx` |
| ProtectedRoute: no token → `/` | `ProtectedRoute.jsx` |
| Controlled form + derived estimate | `BookParcelPage.jsx`: `const estimate = hasValidWeight ? calculateCharge(weight, serviceType) : null` (no state) |

### Task 2: API consumption, lazy loading, performance
| Sub-requirement | File / function |
|---|---|
| Base URL from `VITE_API_URL` | `services/api.js` |
| GET /parcels/my in useEffect with a Bearer token | `MyParcelsPage.jsx` → `getMyParcels(token)` |
| `parcels`, `loading`, `error` states; `finally` resets loading | `MyParcelsPage.jsx` |
| Exact error text "Unable to load your parcels. Please try again." | `MyParcelsPage.jsx` |
| 401 → `logout()` + redirect `/` | catch block in `MyParcelsPage.jsx` (also Book and Agent pages) |
| Client-side status filter, no new request | `visibleParcels = parcels.filter(...)` at render |
| Cancel → PATCH, update one item in state | `confirmCancel()` uses `map` to replace the updated parcel |
| Book form → POST, show trackingId | `BookParcelPage.jsx` success card |
| Lazy AgentPanel, fallback "Loading agent tools…", non-agent → /my-parcels | `App.jsx`, `ProtectedRoute role="agent"` |
| Bundle table, chunk screenshot, Slow 3G screenshot | README table; `docs/evidence/*.txt`; screenshots (manual) |

### Task 3: Express API, middleware, JWT
| Sub-requirement | File |
|---|---|
| 8 endpoints | `routes/authRoutes.js`, `hubRoutes.js`, `parcelRoutes.js` |
| requestLogger with `res.on('finish')` | `middleware/requestLogger.js` |
| authGuard → `req.user = { id, role }`, 401 | `middleware/authGuard.js` |
| `authorize(...roles)` → 403 | `middleware/authorize.js` |
| validateParcel → 400 before the DB | `middleware/validateParcel.js` (runs before `createParcel`) |
| 404 handler + error handler last, no stack | `middleware/notFound.js`, `errorHandler.js`, order in `server.js` |
| Password never returned | `select: false` + `toPublicCustomer()` + `toJSON` transform |
| Register ignores role | `role: 'customer'` hard-coded in `register()` |
| Richardson level | README |

### Task 4: Mongoose schemas and business rules
| Sub-requirement | File / function |
|---|---|
| `MONGO_URI` from `.env` | `config/db.js` |
| Customer / Hub / Parcel schemas, `timestamps: true` | `models/*.js` |
| Compound index `{ customerId: 1, createdAt: -1 }` | `models/Parcel.js` |
| Seed ≥ 3 hubs, one closed | `seed.js` |
| Hub missing/closed → 400; server charge; tracking ID; 201 | `createParcel()` |
| Cancel only when booked (else 400); owner only (403) | `cancelParcel()` |
| Forward-only status via `STATUS_FLOW` index + 1 | `updateParcelStatus()` |
| /parcels/my filter, sort, populate | `getMyParcels()` |
| ValidationError 400 list, 11000 → 409, CastError → 400 | `middleware/errorHandler.js` |

### Task 5: Caching, events, scaling
| Sub-requirement | File / function |
|---|---|
| node-cache 60 s TTL, key `hubs:all`, X-Cache HIT/MISS | `utils/cache.js`, `getHubs()` |
| PATCH hub → `cache.del` | `toggleHub()` |
| Timing table | README (re-measure in Postman, see Guide 1 §7) |
| Custom `EventEmitter` class, single instance | `events/parcelEvents.js` |
| Emit `parcel-booked` with trackingId, city, email | `createParcel()` |
| Listener in a separate file, 2 s delay, start/done logs, try/catch | `listeners/notificationListener.js` |
| Registered once at start | `require('./listeners/notificationListener')` in `server.js` |
| 201 without waiting | `setImmediate` + async function, not awaited |
| Scaling analysis | README |

## 3. Development and verification workflow

1. Backend: models → middleware → controllers → routes → `server.js`. Seed, then test with Postman.
2. Frontend: AuthContext → ProtectedRoute/NavBar → pages → ParcelCard. Build once **without** lazy loading and record the size.
3. Switch AgentPanel to `React.lazy`, rebuild, and record the size and chunk.
4. Integration test in the browser as the customer and as the agent.
5. Capture the screenshots (Guide 1 §7) and fill in the README timing table with Postman values.
6. Write the PDF report, then make the final commit and push.

## 4. Commit history (genuine milestones)

Commits made so far reflect the actual order of work:

1. `Initial commit` / `Set up js files and middleware` (yours)
2. `Add Express backend: models, auth, parcels, hubs, middleware`
3. `Add React frontend: pages, ParcelCard, routing, AuthContext` (AgentPanel eager, used for the baseline size)
4. `Lazy-load AgentPanel with React.lazy and Suspense`
5. Docs, README and test fixes (next)

Suggested further commits as you work: `Add Postman evidence and timing table`, `UI polish: …`, `Configure deployment (Render/Vercel)`. Commit only real changes. Never rewrite or backdate history.

```powershell
git add -A
git status          # confirm no .env or node_modules
git commit -m "Describe the real change"
git push origin main
git rev-parse HEAD  # final commit SHA for the Google Form
```

## 5. Final submission checklist

- [ ] Repo is **public** and named `itue301-exam-24ce141-<batch>` (e.g. `itue301-exam-24ce141-A`)
- [ ] `/frontend` and `/backend` folders, `README.md`, both `.env.example` files committed
- [ ] `git ls-files | Select-String "\.env$"` returns nothing (no real `.env` committed)
- [ ] README has run steps, Richardson level, bundle table, cache timing table (Postman values), scaling analysis
- [ ] `24CE141_SetA_Report.pdf` with all 7 screenshot groups:
  - [ ] MyParcelsPage: cards, badges, filter
  - [ ] Postman POST /parcels → 201
  - [ ] Postman 400 or 409
  - [ ] Build output with the AgentPanel chunk + Network tab under Slow 3G
  - [ ] Postman X-Cache MISS then HIT
  - [ ] Console: POST log line before `[NOTIFY] done`
  - [ ] Compass: a saved Parcel document
- [ ] Google Form: repo link + final commit SHA + PDF, before the window closes
