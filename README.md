# MediSlot — Clinic Appointment Booking System

Prepared against **ITUE301 AWDF Set B**. This is a pre-exam practice scaffold, not a substitute for understanding or verifying the implementation. Run it locally, test every requirement, and be ready to explain it.


## Latest update — Doctor dashboard and UI refresh
- Replaced the doctor-panel placeholder with a dashboard showing assigned patient appointments, patient contact details, visit metrics, appointment statuses, and next-step actions.
- Added `GET /api/v1/appointments/doctor/my`; doctor appointment reads are scoped to the authenticated doctor's linked Doctor profile.
- Doctor status changes are restricted to that doctor's own appointments and must follow the required forward-only sequence.
- Doctors can change only their own availability; patients cannot book doctors marked unavailable.
- Added `userId` linkage to Doctor profiles. On first doctor dashboard load, an unlinked doctor account is matched by exact User name to the seeded Doctor name and linked.
- Refreshed the navigation, patient appointment cards, login styling, and responsive doctor dashboard.
- AuthContext login/logout callbacks are stable so the dashboard data-loading effect does not repeatedly refetch.

## Stack
- React + Vite, React Router
- Node.js + Express
- MongoDB Atlas + Mongoose
- bcryptjs, jsonwebtoken, node-cache, Node.js EventEmitter

## Requirements
- Node.js 20+ and npm
- MongoDB Atlas database and a database user
- Git

## Setup

### 1. Backend
```bash
cd backend
cp .env.example .env
# Edit .env and add your MongoDB URI and a long random JWT secret
npm install
npm run seed
npm run dev
```
Backend runs at `http://localhost:5003`.

### 2. Frontend
Open another terminal:
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Frontend runs at `http://localhost:5173`.

### Demo accounts
Register a patient from the UI. The seed script creates three Doctor documents, but **does not create doctor login users**. To test the doctor dashboard, create a User document manually with `role: "doctor"`, a bcrypt password hash, and a `name` that exactly matches one seeded doctor (for example `Dr. Aisha Mehta`). The first login links that User to the matching Doctor profile. See `backend/README-DOCTOR-ACCOUNT.md`.

## Environment variables
Never commit `.env`. `.env.example` contains placeholders only.

## API routes
| Method | Route | Access |
|---|---|---|
| POST | `/api/v1/auth/register` | Public |
| POST | `/api/v1/auth/login` | Public |
| GET | `/api/v1/doctors` | Public, cached |
| PATCH | `/api/v1/doctors/:id` | Doctor |
| POST | `/api/v1/appointments` | Patient |
| GET | `/api/v1/appointments/my` | Patient |
| GET | `/api/v1/appointments/doctor/my` | Doctor, own profile only |
| PATCH | `/api/v1/appointments/:id/cancel` | Authenticated owner |
| PATCH | `/api/v1/appointments/:id/status` | Doctor |

## Richardson Maturity Model
The API reaches **Level 2**: it exposes resource-oriented URLs and uses HTTP methods and status codes to represent operations and outcomes. It does not implement HATEOAS links, so it does not reach Level 3.

## Task 2 — Bundle-size evidence
Record real measurements from your own machine after building. Do not invent these numbers.

| Build | Main JS bundle |
|---|---|
| Before lazy loading | TODO — record from baseline build |
| After lazy loading | TODO — record from final build |

The `/doctor` route is loaded with `React.lazy()` and `Suspense`; verify the separate chunk in `frontend/dist/assets` and the browser Network tab with Slow 3G. The doctor dashboard shows only appointments assigned to the logged-in doctor, supports the forward-only visit workflow (booked → checked-in → in-consultation → completed), and lets the doctor toggle their own booking availability.

## Task 5 — Cache response-time evidence
Use Postman/Thunder Client to make three requests that are cache MISS and three subsequent HIT requests. Record the actual response times.

| Request | X-Cache | Time (ms) |
|---|---|---:|
| MISS 1 | MISS | TODO |
| MISS 2 (after expiry/clear) | MISS | TODO |
| MISS 3 (after expiry/clear) | MISS | TODO |
| HIT 1 | HIT | TODO |
| HIT 2 | HIT | TODO |
| HIT 3 | HIT | TODO |
| Average MISS | — | TODO |
| Average HIT | — | TODO |

Interpretation: cache hits should generally avoid the database read and be faster, but actual results depend on network and runtime conditions.

## Scaling analysis (3–5 lines)
With three backend instances, each process-local `node-cache` has a different value, so invalidation on one instance does not invalidate the others; use Redis or another shared cache with coordinated invalidation. An in-process EventEmitter only reaches listeners in the instance that emitted it; use a shared queue/pub-sub or message broker for cross-instance work. A read-then-insert slot clash check can race when two instances book concurrently; enforce the invariant with a database-level atomic strategy/unique reservation key or transaction and retry handling. Keep API instances stateless and move shared state to external infrastructure.

## Important implementation notes
- The appointment API computes the fee on the server and ignores any client-supplied fee.
- Date values are normalized to UTC midnight before slot comparison.
- The clash lookup excludes cancelled appointments.
- A simple lookup followed by insert can still race under truly concurrent requests. The README scaling analysis calls this out; production-grade prevention needs a database-enforced reservation invariant.
- Event listener failures are caught and logged; the HTTP response does not await the simulated reminder.
- `requestLogger` uses `res.on('finish')` to capture the final status.

## Submission evidence checklist
Capture your own genuine evidence:
1. MyAppointments page showing cards, status badges and both filters.
2. Postman POST appointment returning 201.
3. Postman duplicate slot returning 409.
4. Build output showing the DoctorPanel chunk and Network tab under Slow 3G proving it loads on `/doctor`.
5. Response headers showing `X-Cache: MISS`, then `HIT`.
6. Console showing POST response log before `[REMINDER] done`.
7. MongoDB Atlas/Compass showing a saved Appointment document.

Final PDF filename: `[RollNo]_SetB_Report.pdf`. Include the repository URL and final commit SHA in the faculty Google Form.
