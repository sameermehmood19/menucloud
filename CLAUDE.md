# MenuCloud

University cloud computing prototype: a multi-restaurant digital menu system. Keep the code simple enough for 4 students to read and explain.

**Status: scaffold only.** Every service has just a `GET /health` endpoint; no features yet.

## What it does (target)
- Admin logs in (JWT), adds restaurants (auto codes REST001, REST002, ...), activates/deactivates subscriptions, uploads/replaces a menu image per restaurant, sees last update time and menu history.
- Each restaurant has a full-screen page `/display/REST001` that shows its active menu and updates without refresh (Server-Sent Events, 10-second polling as fallback).
- Menu images live in AWS S3; data in PostgreSQL.

## Architecture
```
Browser -> gateway (Nginx :80)  [local dev: Vite proxy :5173]
             /api/auth        -> auth-service       :4001
             /api/restaurants -> restaurant-service :4002
             /api/menus       -> menu-service       :4003
             /api/events      -> realtime-service   :4004  (SSE, buffering off)
             /                -> frontend (React)
services -> PostgreSQL (Docker: postgres container, local dev: Neon)
menu-service -> AWS S3
```
Planned data flow: admin uploads image -> menu-service stores it in S3 and inserts a `menus` row -> notifies realtime-service -> realtime-service pushes an SSE event -> display page reloads the image. The display page also polls every 10 s in case SSE drops.

Gateway/proxy strips the `/api/<name>` prefix, so inside a service routes are just `/health`, `/login`, etc.

## Layout
| Path | Purpose |
|---|---|
| `services/auth-service` | admin login, JWT (port 4001) |
| `services/restaurant-service` | restaurant CRUD, REST### codes, activate/deactivate (4002) |
| `services/menu-service` | image upload to S3, menu history (4003) |
| `services/realtime-service` | SSE endpoint (4004) |
| `frontend` | React + Vite + Tailwind + React Router (routes: `/login`, `/admin`, `/display/:code`) |
| `gateway` | Nginx reverse proxy (Docker only) |
| `db/init.sql` | tables: `admins`, `restaurants`, `menus` |
| `scripts/db-init.js` | runs `db/init.sql` against `DATABASE_URL` |

## Conventions
- Node.js 20+, plain JavaScript, CommonJS in services, ESM in frontend.
- Each service: own `package.json` and `Dockerfile`, entry `src/index.js`; grow into `src/routes/`, `src/db.js` when features arrive.
- Every service exposes `GET /health` -> `{ service, status: "ok" }`.
- Config only through environment variables. Services load the root `.env` with `dotenv` (ignored in Docker, where compose injects env). Never commit `.env`.
- `restaurants.is_active` defaults to true. Restaurant `code` is `REST` + zero-padded id (3 digits), generated in restaurant-service.
- Only one menu per restaurant has `is_active = true`; old rows are history.
- Keep it simple: no extra frameworks, ORMs or abstractions.

## Run locally (no Docker)
1. `cp .env.example .env` and set `DATABASE_URL` (Neon connection string), `JWT_SECRET`, admin and AWS values.
2. `npm run install:all` (installs root, 4 services, frontend).
3. `npm run db:init` (creates the tables in your database).
4. `npm run dev` starts all 4 services (`node --watch`) plus Vite on http://localhost:5173.
   Vite proxies `/api/auth|restaurants|menus|events` to ports 4001-4004 (SSE-safe), replacing the gateway.
5. Check: `curl localhost:5173/api/auth/health`.

## Run with Docker (cloud VM)
1. `cp .env.example .env` and fill in the values (`POSTGRES_*`, `JWT_SECRET`, AWS, admin).
2. `docker compose up --build`
3. App at http://localhost (gateway on port 80). `db/init.sql` runs automatically on first start of the postgres container; compose builds its own `DATABASE_URL` pointing at the `postgres` container.
4. Check: `curl localhost/api/auth/health`, `docker compose ps`.

## Not built yet
Auth/JWT login and admin seeding, restaurant CRUD, S3 upload, menu history, SSE + polling display, admin UI.
