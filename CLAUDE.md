# MenuCloud

University cloud computing prototype: a multi-restaurant digital menu system. Keep the code simple enough for 4 students to read and explain.

**Status:** backend and frontend are built and tested end to end (Neon + S3, browser-tested demo flow). Docker/EC2 deployment is written (see docs/DEPLOYMENT.md) but not run yet: no Docker on the dev laptop.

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

Gateway routes (`gateway/routes.inc`) match `/api/<name>` with or without a trailing slash (no 301 redirects: a redirected POST becomes a GET) and use Docker DNS (`resolver 127.0.0.11`) with variables in `proxy_pass`, so a rebuilt container never causes a 502; because of the variables each location rewrites the path itself. The frontend API client treats any non-2xx, redirected, non-JSON or wrongly shaped reply as an error and never sends `undefined` ids.

Gateway/proxy strips the `/api/<name>` prefix, so inside a service routes are just `/health`, `/login`, etc.
**Exception:** `/api/events/X` maps to `/events/X` (so `/api/events/REST001` reaches `GET /events/REST001`). `POST /notify` is internal and is never routed by the gateway.

## Backend (what each service does)
All error responses are `{ "error": "message" }`. Full curl examples are in [README.md](README.md).

| Service | Routes (inside the service) |
|---|---|
| auth-service | `POST /login` (bcrypt, returns JWT, 8h) · `GET /verify` · `POST /change-password {currentPassword,newPassword}` (JWT, min 8 chars). Creates the admin from `ADMIN_EMAIL`/`ADMIN_PASSWORD` only if it does not exist yet, so a changed password survives restarts (to reset it, delete the row in `admins`). |
| restaurant-service | JWT: `GET /`, `POST /`, `GET/PUT/DELETE /:id`, `PATCH /:id/subscription` (body `{is_active}` or empty = flip). `GET /activity` (recent events: created, menu uploaded/replaced, subscription changed; built from `created_at`, `menus.uploaded_at`, `restaurants.subscription_changed_at`). Public: `GET /public/:code` -> `{code, name, is_active, menu}` (`menu` is null when inactive or no upload). Code is built from the serial id in one SQL statement (`REST` + 3-digit id). |
| menu-service | JWT: `GET /info` -> `{bucket, region}` (Settings page) · `POST /:restaurantId/upload` (multipart field `image`, jpg/png checked by magic bytes, 10 MB), `GET /:restaurantId/history`. Public: `GET /image/:menuId` -> 302 to a 5-minute pre-signed S3 URL. |
| realtime-service | `GET /events/:code` (SSE: `connected`, `menu-updated`, `: heartbeat` every 25 s) · `POST /notify {code}` needs header `x-internal-key` = `INTERNAL_API_KEY`. |

Upload flow: menu-service uploads to S3 (`menus/<code>/<time>-<rand>.<ext>`), then in one DB transaction marks the old menu inactive and inserts the new active one, then calls realtime `/notify`. A failed notify does not fail the upload (response has `notified:false`; displays still poll).
`menus.image_url` stores the stable path `/api/menus/image/<id>`, not an S3 URL: the bucket is private and a fresh pre-signed URL is made on each request.

Code layout inside each service: `src/index.js` (setup), `src/routes/*.js`, `src/db.js` (pg pool), `src/middleware/errors.js` (`wrap`, `notFound`, `errorHandler`). Services that check logins (auth, restaurant, menu) share an identical copy of `src/middleware/auth.js` (`requireAuth`) and must use the same `JWT_SECRET`.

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
1. `cp .env.example .env` and set `DATABASE_URL` (Neon connection string), `JWT_SECRET`, `INTERNAL_API_KEY`, admin and AWS values (region, keys, `S3_BUCKET`).
2. `npm run install:all` (installs root, 4 services, frontend).
3. `npm run db:init` (creates the tables in your database; safe to re-run). Re-run it after pulling: it also adds the `restaurants.subscription_changed_at` column the Activity page needs.
   `npm run db:reset` wipes all restaurants and menus and restarts IDs at REST001 (keeps admins; add `-- --s3` to also delete the S3 images).
4. `npm run dev` starts all 4 services (`node --watch-path=./src`, so only source edits restart them) plus Vite on http://localhost:5173.
   Vite proxies `/api/auth|restaurants|menus|events` to ports 4001-4004 (SSE-safe), replacing the gateway.
5. Check: `curl localhost:5173/api/auth/health`.

## Run with Docker (cloud VM)
Full beginner guide for AWS EC2 (ap-southeast-2), HTTPS, CloudWatch and the demo checklist: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). Diagrams, DB design and cloud services: [docs/architecture.md](docs/architecture.md).
1. `cp .env.example .env` and fill in the values (Neon `DATABASE_URL`, `JWT_SECRET`, `INTERNAL_API_KEY`, AWS, admin).
2. `docker compose up -d --build` (the database is Neon; the `postgres` container only starts with `--profile local-db`).
3. App at http://localhost (gateway on port 80). Compose overrides only the `*_SERVICE_URL` values so containers find each other.
4. HTTPS: `docker compose -f docker-compose.yml -f docker-compose.https.yml up -d` with `DOMAIN` in `.env` (uses `gateway/nginx.https.conf.template`; routes shared in `gateway/routes.inc`).
5. Check: `curl localhost/api/auth/health`, `docker compose ps` (all `healthy`).

## Frontend (built)
React 18 + Vite + Tailwind (design tokens in `tailwind.config.js`, from the Figma file) + React Router + `qrcode` (QR images). Routes: `/login`; admin pages guarded by `AdminLayout` (JWT in localStorage `menucloud_token`): `/dashboard`, `/restaurants`, `/restaurants/:id`, `/menus`, `/displays`, `/activity`, `/settings`; public `/display/:code`. Every sidebar item is a real page and highlights when active.
- `src/api.js`: all backend calls (`api.*`), token helpers; a 401 clears the token and fires `menucloud:logout`. Upload uses XHR for progress.
- `src/components/`: Button, Input, Badge, Toggle, Card, Table, Modal, Toast, Sidebar, Topbar, AdminLayout, AddRestaurantModal, EditRestaurantModal, ConfirmModal (delete asks first), RestaurantTable (shared by Dashboard and Restaurants: view/upload/open display/more = edit, copy URL, delete), EmptyState, PageHead.
- `src/lib/`: `format.js`, `useRestaurants.js` (loads the list), `useQuery.js` (top bar search text, kept in `?q=`), `copy.js` (copy with a fallback for plain-http).
- `src/pages/`: Login, Dashboard (real stats, table, add modal, activity derived from data), Restaurants (search via top bar, All/Active/Inactive filter, paging), Menus (grid of current menus), Displays (URL, copy, open, live/paused, QR per display; editable base address so a phone can reach the laptop), Activity (timeline by day), Settings (admin email, change password, version/region/bucket), RestaurantDetail (preview, drag-drop upload, history), Display.
- Display page: polls `/api/restaurants/public/:code` every 10 s and also on SSE `menu-updated`; crossfades two image layers; states loading / no menu / paused / not found / "Reconnecting..." when offline. Sizes use `vmin`.
- The top bar search filters Dashboard / Restaurants / Menus / Displays; on other pages it jumps to `/restaurants?q=`. The bell opens Activity.

## Not built yet
The Docker setup and EC2 deployment have not been run yet.
