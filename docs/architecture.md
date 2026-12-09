# MenuCloud architecture

## 1. System overview

```mermaid
flowchart TB
  subgraph Clients
    A[Admin browser<br/>React dashboard]
    D[Restaurant display<br/>/display/REST001]
  end

  subgraph AWS["AWS ap-southeast-2 (Sydney)"]
    EIP[Elastic IP + Security Group<br/>22 my IP, 80, 443]
    subgraph EC2["EC2 t3.micro, Ubuntu 24.04, Docker Compose"]
      GW["gateway (Nginx :80/:443)<br/>HTTPS via Let's Encrypt"]
      FE[frontend<br/>Nginx + React build]
      AU[auth-service :4001]
      RS[restaurant-service :4002]
      MS[menu-service :4003]
      RT[realtime-service :4004<br/>Server-Sent Events]
    end
    S3[(S3 bucket<br/>menucloud-sameer<br/>private)]
    CW[CloudWatch<br/>CPU, memory, status check, alarm]
  end

  NEON[(Neon PostgreSQL<br/>admins, restaurants, menus)]

  A -->|HTTPS| EIP
  D -->|HTTPS + SSE| EIP
  EIP --> GW
  GW -->|/| FE
  GW -->|/api/auth| AU
  GW -->|/api/restaurants| RS
  GW -->|/api/menus| MS
  GW -->|/api/events| RT
  AU --> NEON
  RS --> NEON
  MS --> NEON
  MS -->|upload image, pre-signed URL| S3
  MS -->|POST /notify internal key| RT
  RT -.->|menu-updated event| D
  D -->|image via 302 redirect| S3
  EC2 -.->|metrics| CW
```

### Upload and live update flow

```mermaid
sequenceDiagram
  participant Admin
  participant GW as Gateway
  participant MS as menu-service
  participant S3
  participant DB as Neon
  participant RT as realtime-service
  participant Disp as Display page
  Disp->>RT: GET /api/events/REST001 (stays open)
  Admin->>GW: POST /api/menus/1/upload (JWT + image)
  GW->>MS: forward
  MS->>S3: PutObject menus/REST001/...
  MS->>DB: transaction: old menu inactive, insert new active
  MS->>RT: POST /notify {code} (x-internal-key)
  RT-->>Disp: event: menu-updated
  Disp->>GW: GET /api/restaurants/public/REST001
  Disp->>GW: GET /api/menus/image/:id
  GW->>S3: 302 to 5-minute pre-signed URL
  Note over Disp: also polls every 10 s if SSE drops
```

## 2. Database design (PostgreSQL on Neon)

```mermaid
erDiagram
  ADMINS {
    serial id PK
    text email UK
    text password_hash "bcrypt"
    timestamptz created_at
  }
  RESTAURANTS {
    serial id PK
    text code UK "REST001, REST002, ..."
    text name
    text location
    text email
    boolean is_active "subscription, default true"
    timestamptz created_at
  }
  MENUS {
    serial id PK
    int restaurant_id FK
    text s3_key "menus/CODE/time-rand.ext"
    text image_url "/api/menus/image/id"
    boolean is_active "one active per restaurant"
    timestamptz uploaded_at
  }
  RESTAURANTS ||--o{ MENUS : "has history of (ON DELETE CASCADE)"
```

| Table | Purpose | Notes |
|---|---|---|
| `admins` | Administrator accounts | Created from `ADMIN_EMAIL`/`ADMIN_PASSWORD` at the first auth-service start; the password can then be changed on the Settings page. Not linked to other tables (single admin role). |
| `restaurants` | One row per restaurant | `code` is `REST` + 3-digit id, built in the same SQL statement as the insert. `is_active` is the subscription flag. |
| `menus` | One row per uploaded image | Only one row per restaurant has `is_active = true`; older rows are the menu history. Index on `(restaurant_id, uploaded_at DESC)`. Deleting a restaurant deletes its rows. |

Relation: **one restaurant has many menus** (1 : N). The image itself is not in the database, only its S3 key.

## 3. Cloud services used

| Service | Used for |
|---|---|
| **Amazon EC2** (t3.micro, Ubuntu 24.04) | Hosts all Docker containers (IaaS). |
| **Elastic IP** | Fixed public address for the server. |
| **VPC security group** | Virtual firewall: SSH only from the admin's IP, HTTP/HTTPS open. |
| **Amazon S3** (`menucloud-sameer`, private) | Object storage for menu images; served through short-lived pre-signed URLs. |
| **AWS IAM** | Credentials/role with least-privilege S3 access; role for the CloudWatch agent. |
| **Amazon CloudWatch** | CPU, status-check and memory metrics (agent), alarms with email notification through **Amazon SNS**. |
| **Neon** (serverless PostgreSQL, external SaaS) | Managed relational database (DBaaS). |
| **Docker / Docker Compose** | Containerized microservices with healthchecks and automatic restart. |
| **Let's Encrypt + sslip.io** (free) | HTTPS certificate and DNS name for the public IP. |

Technology: Node.js 22 (Express) microservices, React + Vite + Tailwind frontend, Nginx reverse proxy, JWT authentication, Server-Sent Events for real-time updates.
