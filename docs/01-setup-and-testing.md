# Guide 1: Setup, Configuration and Testing

All commands work in **Windows PowerShell**. Run them from the project root unless a `cd` is shown.

## 1. Required software

| Software | Version | Check with |
|---|---|---|
| Node.js | 20 or newer (tested on 24.13) | `node -v` |
| npm | 10 or newer | `npm -v` |
| MongoDB | Community Server 7/8 locally **or** a MongoDB Atlas cluster | `mongosh --version` |
| MongoDB Compass | Any (for screenshots) | n/a |
| Postman or Thunder Client | Any | n/a |
| Git | Any | `git --version` |

## 2. Install dependencies

```powershell
cd backend;  npm install;  cd ..
cd frontend; npm install;  cd ..
```

## 3. Configure environment variables

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

Generate a JWT secret and paste it into `backend\.env`:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

| File | Variable | Example | Purpose |
|---|---|---|---|
| backend/.env | `MONGO_URI` | `mongodb://127.0.0.1:27017/swiftparcel` | Database connection |
| backend/.env | `JWT_SECRET` | 64 hex chars | Signs/verifies JWTs |
| backend/.env | `PORT` | `5000` | API port |
| backend/.env | `CLIENT_URL` | `http://localhost:5173` | Allowed CORS origin(s), comma separated |
| frontend/.env | `VITE_API_URL` | `http://localhost:5000` | Backend base URL (no `/api/v1`) |

`.env` files are git-ignored. Only the `.env.example` files are committed.

## 4. MongoDB setup

**Option A: local MongoDB.** Install MongoDB Community Server and tick "Install as a Service". Check that it is running with `Get-Service MongoDB`. Then use `MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel`.

**Option B: MongoDB Atlas.**
1. Create a free M0 cluster.
2. Under Database Access, add a user with a password.
3. Under Network Access, add your IP address (or `0.0.0.0/0` for a demo).
4. Click Connect → Drivers and copy the URI. Add the database name: `mongodb+srv://user:pass@cluster.xxxx.mongodb.net/swiftparcel`.

**Seed hubs and demo accounts.** The seed is safe to run more than once:

```powershell
cd backend
npm run seed
```

It creates 4 hubs (Surat is `isOperational: false`) and two accounts:

| Role | Email | Password |
|---|---|---|
| agent | agent@swiftparcel.com | Agent@123 |
| customer | customer@swiftparcel.com | Customer@123 |

The agent account is written directly to MongoDB with `role: 'agent'`. The register endpoint always forces `customer`. To promote a user manually in mongosh:

```js
use swiftparcel
db.customers.updateOne({ email: "someone@example.com" }, { $set: { role: "agent" } })
```

## 5. Run the application

Use two terminals:

```powershell
# Terminal 1 - backend
cd backend
npm start            # or: npm run dev (auto-restart on change)

# Terminal 2 - frontend
cd frontend
npm run dev
```

| What | URL |
|---|---|
| Frontend | http://localhost:5173 |
| API base | http://localhost:5000/api/v1 |
| Health check | http://localhost:5000/api/v1/health |

Production build of the frontend: `cd frontend; npm run build; npm run preview`.

## 6. Postman testing

1. Import `docs/SwiftParcel.postman_collection.json`.
2. Run **Auth → Login customer** and **Auth → Login agent**. Their test scripts save `customerToken` and `agentToken`.
3. Run **Hubs → List hubs**. This saves an operational `hubId`.
4. Run the requests in the **Parcels** folder.

### Sample test cases

| # | Request | Expected |
|---|---|---|
| 1 | Register with `"role":"admin"` | 201, `role: "customer"`, no password in body |
| 2 | Register the same email again | 409 `email already exists` |
| 3 | Login with a wrong password | 401 |
| 4 | GET /hubs twice | 1st `X-Cache: MISS`, 2nd `X-Cache: HIT` |
| 5 | PATCH /hubs/:id as agent, then GET /hubs | GET is `MISS` and shows the toggled hub |
| 6 | PATCH /hubs/:id as customer | 403 |
| 7 | POST /parcels with no token | 401 |
| 8 | POST /parcels with an empty city, weight "heavy" and service "overnight" | 400 with 3 errors (no DB call) |
| 9 | POST /parcels from the Surat (closed) hub | 400 not operational |
| 10 | POST /parcels with `originHubId: "abc"` | 400 `Invalid _id: abc` (CastError) |
| 11 | POST /parcels with `weightKg: 45` | 400 `Validation failed` with message list |
| 12 | POST /parcels, 2 kg express with `charge: 1` | 201, `charge: 135` (server-computed) |
| 13 | PATCH /parcels/:id/status booked → delivered | 400 (skipped step) |
| 14 | PATCH /parcels/:id/status booked → in-transit | 200 |
| 15 | PATCH /parcels/:id/cancel when in-transit | 400 |
| 16 | PATCH /parcels/:id/cancel by another customer | 403 |
| 17 | GET /anything-unknown | 404 `{ success:false, message }` |

## 7. Capturing the report evidence

| Screenshot | How |
|---|---|
| MyParcels with badges and filter | Log in as the customer, book 3–4 parcels, move some forward as the agent, then open /my-parcels and use the filter |
| POST /parcels 201 | Postman: "Book parcel (201)" |
| 400 or 409 error | Postman: "Register duplicate email (409)" or "weight 45 kg (400)" |
| Separate AgentPanel chunk | `cd frontend; npm run build` shows `dist/assets/AgentPanel-xxxx.js` |
| Network tab under Slow 3G | DevTools → Network → throttle "Slow 3G" → filter JS. Log in as the customer: there is no AgentPanel chunk. Log in as the agent and open /agent: `AgentPanel-xxxx.js` downloads and "Loading agent tools…" shows briefly. Use `npm run preview` for the built chunk names. |
| X-Cache MISS then HIT | Postman: send "List hubs" twice and open the Headers tab |
| Console ordering | Book a parcel and watch the backend terminal: the `POST /api/v1/parcels 201 xx ms` line prints before `[NOTIFY] done` |
| Saved Parcel document | Compass → swiftparcel → parcels |

**Cache timing table:** call "Toggle hub" then "List hubs" to get a MISS, then "List hubs" again to get a HIT. Repeat 3 times and copy Postman's response time for each. Toggle the hub back afterwards.

## 8. Troubleshooting

| Problem | Fix |
|---|---|
| `MONGO_URI is not set` | `backend\.env` is missing; copy it from `.env.example` |
| `connect ECONNREFUSED 127.0.0.1:27017` | MongoDB is not running: `Start-Service MongoDB` |
| Atlas `bad auth` or timeout | Check the user/password (URL-encode special characters) and the Network Access IP list |
| Frontend shows "Cannot reach the server" | Backend is not running or `VITE_API_URL` is wrong. Restart `npm run dev` after editing `.env` |
| CORS error in the browser | Add the frontend origin to `CLIENT_URL` and restart the backend |
| `EADDRINUSE :5000` | Another process uses the port: change `PORT` or stop it (`Get-NetTCPConnection -LocalPort 5000`) |
| Always 401 after a while | The JWT expired (1 h): log in again |
| Agent Panel redirects to /my-parcels | The logged-in user is not an agent; run `npm run seed` and use the agent account |
