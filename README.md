# MenuCloud

Multi-restaurant digital menu system (university cloud computing prototype).
Architecture, conventions and how to run it are in [CLAUDE.md](CLAUDE.md).

## API

All examples use the Vite dev server (`http://localhost:5173`) or the Nginx gateway (`http://localhost`) — both expose the same `/api/...` paths. Replace `BASE` accordingly:

```bash
BASE=http://localhost:5173
```

Errors always look like `{ "error": "message" }` with a matching HTTP status (400 bad input, 401 not logged in, 404 not found, 413 file too large).
Protected routes need the header `Authorization: Bearer <token>`.

### Auth service (`/api/auth`)

**Log in** — the admin is created from `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env` when the service starts.
```bash
curl -X POST $BASE/api/auth/login -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"your-password"}'
# -> { "token": "eyJ...", "expiresIn": "8h", "admin": { "id": 1, "email": "..." } }

TOKEN=eyJ...   # paste the token for the next examples
```

**Check a token**
```bash
curl $BASE/api/auth/verify -H "Authorization: Bearer $TOKEN"
# -> { "valid": true, "admin": { "id": 1, "email": "..." } }
```

### Restaurant service (`/api/restaurants`)

**Create** (code `REST001`, `REST002`, ... is generated automatically; `is_active` starts as `true`)
```bash
curl -X POST $BASE/api/restaurants -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"name":"Pasta Palace","location":"Main Street 5","email":"pasta@example.com"}'
```

**List all** (includes the active menu's `menu_image_url` and `menu_updated_at`)
```bash
curl $BASE/api/restaurants -H "Authorization: Bearer $TOKEN"
```

**Get one / update / delete**
```bash
curl $BASE/api/restaurants/1 -H "Authorization: Bearer $TOKEN"

curl -X PUT $BASE/api/restaurants/1 -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"name":"Pasta Palace 2","location":"Park Road 1","email":"new@example.com"}'

curl -X DELETE $BASE/api/restaurants/1 -H "Authorization: Bearer $TOKEN"     # -> 204
```

**Activate / deactivate subscription** (send `is_active`, or send nothing to flip the current value)
```bash
curl -X PATCH $BASE/api/restaurants/1/subscription -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" -d '{"is_active":false}'
curl -X PATCH $BASE/api/restaurants/1/subscription -H "Authorization: Bearer $TOKEN"
```

**Public lookup for the display page** (no token). `menu` is `null` when the subscription is inactive or nothing was uploaded.
```bash
curl $BASE/api/restaurants/public/REST001
# -> { "code":"REST001", "name":"Pasta Palace", "is_active":true,
#      "menu": { "image_url":"/api/menus/image/7", "uploaded_at":"2026-..." } }
```

### Menu service (`/api/menus`)

**Upload or replace a menu** (JPG/PNG, max 10 MB, form field `image`). The previous menu becomes inactive and stays in the history; displays of that restaurant are notified.
```bash
curl -X POST $BASE/api/menus/1/upload -H "Authorization: Bearer $TOKEN" -F "image=@menu.jpg"
# -> 201 { "menu": { "id":7, "image_url":"/api/menus/image/7", "is_active":true, "uploaded_at":"..." },
#          "restaurant_code":"REST001", "notified":true }
```

**Menu history** (newest first, plus the last update time)
```bash
curl $BASE/api/menus/1/history -H "Authorization: Bearer $TOKEN"
```

**Show an image** (no token). The bucket is private: this redirects (302) to a short-lived pre-signed S3 URL, so use it directly in an `<img src>`.
```bash
curl -L -o menu.jpg $BASE/api/menus/image/7
```

### Realtime service (`/api/events`)

**Listen for menu changes of one restaurant** (Server-Sent Events, no token). Sends `event: menu-updated` whenever a new menu is uploaded, and a `: heartbeat` comment every 25 s.
```bash
curl -N $BASE/api/events/REST001
# event: connected
# data: {"code":"REST001"}
#
# event: menu-updated
# data: {"code":"REST001","at":"2026-..."}
```

**Notify** — `POST /notify` is internal: menu-service calls it directly (`REALTIME_SERVICE_URL`) with the `x-internal-key` header (`INTERNAL_API_KEY` from `.env`). It is not reachable through the gateway. To test it locally call the service port:
```bash
curl -X POST http://localhost:4004/notify -H "x-internal-key: $INTERNAL_API_KEY" \
  -H "Content-Type: application/json" -d '{"code":"REST001"}'
# -> { "code":"REST001", "delivered": 1 }
```

### Health checks
`GET /api/auth/health`, `/api/restaurants/health`, `/api/menus/health`, `/api/events/health`
