# Deploying MenuCloud on AWS EC2 (beginner guide)

Region for everything: **ap-southeast-2 (Sydney)**. Your S3 bucket `menucloud-sameer` is already there.
Database: **Neon** (same `DATABASE_URL` as local development). Everything else runs in Docker on one EC2 server.

```
Browser -> EC2 (Elastic IP) -> gateway (nginx :80/:443) -> auth / restaurant / menu / realtime / frontend containers
                                                          menu-service -> S3 (menucloud-sameer)
                                                          all services -> Neon PostgreSQL
```

Commands marked **[PowerShell]** run on your Windows laptop. Commands marked **[Server]** run inside the EC2 SSH session.

---

## 1. Launch the EC2 server

1. Sign in to https://console.aws.amazon.com/ and set the region (top right) to **Asia Pacific (Sydney) ap-southeast-2**. Check it again on every page.
2. Open **EC2 -> Instances -> Launch instances**.
3. Fill in:
   - **Name:** `menucloud`
   - **AMI:** *Ubuntu Server 24.04 LTS* (64-bit x86, "Free tier eligible")
   - **Instance type:** `t3.micro` (free tier; only 1 GB RAM, see the swap step below)
   - **Key pair:** *Create new key pair* -> name `menucloud-key`, type RSA, format **.pem** -> *Create*. The file downloads to `Downloads`. Keep it safe; you cannot download it again.
   - **Network settings -> Edit**, create a new security group `menucloud-sg` with these rules:

     | Type  | Port | Source |
     |-------|------|--------|
     | SSH   | 22   | **My IP** (never 0.0.0.0/0) |
     | HTTP  | 80   | Anywhere (0.0.0.0/0) |
     | HTTPS | 443  | Anywhere (0.0.0.0/0) |

   - **Configure storage:** 20 GiB gp3 (free tier allows up to 30).
4. Click **Launch instance**.

> If your home IP changes (new Wi-Fi), SSH stops working: EC2 -> Security Groups -> `menucloud-sg` -> Edit inbound rules -> SSH -> *My IP*.

## 2. Elastic IP (a fixed public address)

1. EC2 -> **Elastic IPs -> Allocate Elastic IP address -> Allocate**.
2. Select it -> **Actions -> Associate Elastic IP address** -> choose instance `menucloud` -> *Associate*.
3. Write down this address. Below it is written `YOUR_IP` (example: `13.211.45.67`).

Keep the Elastic IP attached to a running instance. An unattached one costs money, and since Feb 2024 AWS charges a small hourly fee for every public IPv4 address, so release it when the project is over (see section 10).

## 3. Connect with SSH from Windows PowerShell

Open PowerShell (Windows 11 already includes `ssh`). Lock down the key file once (SSH refuses keys that other users can read):

```powershell
$key = "$env:USERPROFILE\Downloads\menucloud-key.pem"
icacls $key /inheritance:r
icacls $key /grant:r "$($env:USERNAME):(R)"
```

Connect (replace `YOUR_IP`):

```powershell
ssh -i "$env:USERPROFILE\Downloads\menucloud-key.pem" ubuntu@YOUR_IP
```

Type `yes` for the fingerprint question. The prompt should become `ubuntu@ip-...:~$`. Type `exit` to leave.

## 4. Prepare the server  [Server]

Update, add 2 GB swap (a t3.micro has 1 GB RAM; building the React app can run out of memory without it):

```bash
sudo apt-get update && sudo apt-get upgrade -y
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile
sudo mkswap /swapfile && sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
free -h
```

Install Docker Engine + Compose plugin (official method):

```bash
sudo apt-get install -y ca-certificates curl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo $VERSION_CODENAME) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker ubuntu
```

Log out and in again so the group change applies, then test:

```bash
exit
```
```powershell
ssh -i "$env:USERPROFILE\Downloads\menucloud-key.pem" ubuntu@YOUR_IP
```
```bash
docker --version && docker compose version
docker run --rm hello-world
```

## 5. Get the code  [Server]

```bash
sudo apt-get install -y git
git clone https://github.com/sameermehmood19/menucloud.git
cd menucloud
git checkout main
```

(If the repo is private, use a GitHub personal access token as the password, or make the repo public for the demo.)

## 6. Create `.env` on the server  [Server]

`.env` is never committed, so you must create it on the server.

```bash
cp .env.example .env
nano .env
```

Fill in (copy the values from your laptop `.env`; keep the same Neon database and S3 bucket):

| Variable | Value |
|---|---|
| `DATABASE_URL` | your **Neon** connection string (ends with `?sslmode=require`) |
| `JWT_SECRET` | long random string (generate: `openssl rand -hex 32`) |
| `INTERNAL_API_KEY` | another random string (`openssl rand -hex 24`) |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | the admin login you will use for the demo |
| `AWS_REGION` | `ap-southeast-2` |
| `S3_BUCKET` | `menucloud-sameer` |
| `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` | your IAM user keys (see the tip below) |

Leave `POSTGRES_*` and the `*_SERVICE_URL` lines as they are (compose overrides the URLs). Save in nano: `Ctrl+O`, `Enter`, `Ctrl+X`. Then `chmod 600 .env`.

> **Tip (safer than keys):** instead of access keys, create an IAM role with `s3:PutObject` + `s3:GetObject` on `arn:aws:s3:::menucloud-sameer/*`, attach it to the instance (EC2 -> Actions -> Security -> Modify IAM role) and leave both `AWS_*KEY*` lines empty. The AWS SDK picks the role up automatically. Containers reach the role through the instance metadata service, which needs *hop limit 2*: EC2 -> select instance -> Actions -> Instance settings -> Modify instance metadata options -> *Metadata response hop limit* = 2. An instance has only one role, so if you do this, add the S3 permissions to the same `menucloud-ec2-role` used in section 9. If this feels complicated, just use the access keys.

Neon tables: you already ran `npm run db:init` against this Neon database from your laptop, so the tables exist. If this is a fresh Neon database, run this once on the server:

```bash
docker run --rm -v "$PWD":/w -w /w --env-file .env node:22-alpine sh -c "npm i --no-save pg dotenv >/dev/null 2>&1 && node scripts/db-init.js"
```

## 7. Start everything  [Server]

```bash
docker compose up -d --build
```

The first build takes 5-10 minutes on a t3.micro. Then:

```bash
docker compose ps
```

Wait until every row says `Up ... (healthy)` (gateway, frontend, auth-service, restaurant-service, menu-service, realtime-service; takes about 30 seconds after the build). Quick checks:

```bash
curl localhost/health
curl localhost/api/auth/health
curl localhost/api/restaurants/health
curl localhost/api/menus/health
```

Open **http://YOUR_IP** in your laptop browser and log in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

Useful commands: `docker compose logs -f menu-service` (live logs), `docker compose restart menu-service`, `docker compose down` (stop), `git pull && docker compose up -d --build` (deploy an update).

### Optional: local Postgres container instead of Neon

Only if you want the database on the server itself. In `.env` set `POSTGRES_PASSWORD=...` and
`DATABASE_URL=postgresql://menucloud:<POSTGRES_PASSWORD>@postgres:5432/menucloud`, then:

```bash
docker compose --profile local-db up -d --build
```

The tables are created automatically on the first start of that container. For the report and demo, Neon is the default.

---

## 8. HTTPS (free): sslip.io + Certbot

HTTPS needs a domain name. **sslip.io** gives you one for free: `13-211-45-67.sslip.io` resolves to `13.211.45.67`. (`13.211.45.67.nip.io` works the same way; Let's Encrypt limits are shared per provider, so if one is rate-limited try the other.)

1. Work out your name: replace dots with dashes. For `YOUR_IP = 13.211.45.67` -> `13-211-45-67.sslip.io`. Check it from the server: `nslookup 13-211-45-67.sslip.io`.
2. The app must already be running over HTTP (section 7). Install Certbot and create the challenge folder  [Server]:

```bash
sudo apt-get install -y certbot
sudo mkdir -p /var/www/certbot
```

3. Get the certificate (the gateway serves the challenge files from `/var/www/certbot`; the folder is already mounted by `docker-compose.yml`):

```bash
sudo certbot certonly --webroot -w /var/www/certbot -d 13-211-45-67.sslip.io --agree-tos -m YOUR_EMAIL --no-eff-email
```

   If compose started before the folder existed, run `docker compose up -d --force-recreate gateway` first.

4. Tell compose the domain, then start with the HTTPS add-on:

```bash
echo "DOMAIN=13-211-45-67.sslip.io" >> .env
docker compose -f docker-compose.yml -f docker-compose.https.yml up -d --build
```

   This uses `gateway/nginx.https.conf.template` (port 80 redirects to 443; port 443 has the certificate and the same `/api/...` routes, including the unbuffered SSE route).
5. Open **https://13-211-45-67.sslip.io**. The padlock should appear.
6. Automatic renewal (Certbot installs a timer; make nginx reload the new certificate):

```bash
sudo tee /etc/letsencrypt/renewal-hooks/deploy/reload-gateway.sh > /dev/null <<'HOOK'
#!/bin/sh
cd /home/ubuntu/menucloud && docker compose -f docker-compose.yml -f docker-compose.https.yml exec -T gateway nginx -s reload
HOOK
sudo chmod +x /etc/letsencrypt/renewal-hooks/deploy/reload-gateway.sh
sudo certbot renew --dry-run
```

From now on always use both `-f` files (put them in an alias if you like): `docker compose -f docker-compose.yml -f docker-compose.https.yml ...`.

---

## 9. Monitoring with CloudWatch

EC2 sends CPU and status checks to CloudWatch automatically. **Memory is not sent by default**, so install the CloudWatch agent.

### 9.1 Give the server permission (IAM role)
1. AWS Console -> **IAM -> Roles -> Create role** -> *AWS service* -> use case **EC2** -> Next.
2. Attach the policy **CloudWatchAgentServerPolicy** -> Next -> role name `menucloud-ec2-role` -> Create.
3. EC2 -> Instances -> select `menucloud` -> **Actions -> Security -> Modify IAM role** -> pick `menucloud-ec2-role` -> *Update IAM role*.

### 9.2 Install and start the agent  [Server]

```bash
cd ~
wget https://amazoncloudwatch-agent-ap-southeast-2.s3.ap-southeast-2.amazonaws.com/ubuntu/amd64/latest/amazon-cloudwatch-agent.deb
sudo dpkg -i -E ./amazon-cloudwatch-agent.deb

sudo tee /opt/aws/amazon-cloudwatch-agent/etc/amazon-cloudwatch-agent.json > /dev/null <<'JSON'
{
  "agent": { "metrics_collection_interval": 60, "run_as_user": "root" },
  "metrics": {
    "append_dimensions": { "InstanceId": "${aws:InstanceId}" },
    "metrics_collected": {
      "mem":  { "measurement": ["mem_used_percent"] },
      "disk": { "measurement": ["used_percent"], "resources": ["/"] },
      "swap": { "measurement": ["swap_used_percent"] }
    }
  }
}
JSON

sudo /opt/aws/amazon-cloudwatch-agent/bin/amazon-cloudwatch-agent-ctl -a fetch-config -m ec2 -c file:/opt/aws/amazon-cloudwatch-agent/etc/amazon-cloudwatch-agent.json -s
sudo systemctl status amazon-cloudwatch-agent --no-pager
```

Status should say `active (running)`. (The agent role access to instance metadata works because the agent runs on the host, not in Docker.)

### 9.3 See the metrics (for screenshots in the report)
Console region **ap-southeast-2** -> **CloudWatch -> Metrics -> All metrics**:
- **EC2 -> Per-Instance Metrics** -> `CPUUtilization` (tick it).
- **CWAgent** -> `InstanceId` -> `mem_used_percent` (appears after about 5 minutes).
- **EC2 -> Per-Instance Metrics** -> `StatusCheckFailed` (0 = healthy).
Also: EC2 -> Instances -> select instance -> **Status checks** and **Monitoring** tabs.

### 9.4 Health-check alarm (status check + email)
1. CloudWatch -> **Alarms -> Create alarm -> Select metric -> EC2 -> Per-Instance Metrics** -> `StatusCheckFailed` for your instance -> Select metric.
2. Statistic **Maximum**, period **1 minute**. Condition: *Static*, *Greater/Equal* `1`. Next.
3. Notification: *Create new topic* `menucloud-alerts`, enter your email -> *Create topic*. **Open the confirmation email from AWS and click Confirm subscription.**
4. (Optional EC2 action: *Recover this instance*.) Alarm name `menucloud-status-check` -> Create.

Repeat for memory: metric **CWAgent -> mem_used_percent**, *Greater* than `85` for 2 of 2 periods, same SNS topic, name `menucloud-high-memory`.

To test an alarm, temporarily set the memory threshold to `1`; it goes to *In alarm* within a few minutes and sends the email. Set it back to `85` afterwards.

### 9.5 Docker healthchecks
Every container has a `healthcheck` in `docker-compose.yml` (`GET /health` every 15 s, 5 retries). `restart: unless-stopped` restarts crashed containers, and the gateway only starts once all services are healthy.

```bash
docker compose ps                 # STATUS column shows (healthy) / (unhealthy)
docker inspect --format '{{.State.Health.Status}}' menucloud-auth-service-1
docker stats --no-stream          # CPU / memory per container
```

---

## 10. Troubleshooting

| Problem | Fix |
|---|---|
| `ssh: Permission denied (publickey)` | Wrong key path, or the .pem permissions: redo the `icacls` commands in section 3. Use user `ubuntu`. |
| `ssh: Connection timed out` | Your IP changed. Update the SSH rule in the security group to *My IP*. Also check you used the Elastic IP and the instance is running. |
| Browser cannot open `http://YOUR_IP` | Security group must allow port 80 from anywhere. Check `docker compose ps`; test `curl localhost/health` on the server. |
| `permission denied ... docker.sock` | You did not log out and in after `usermod -aG docker ubuntu`. |
| Build killed / `exit code 137` / server freezes | Out of memory. Check swap: `free -h` (section 4). Retry `docker compose up -d --build`. |
| A container is `unhealthy` or restarting | `docker compose logs --tail 50 <service>`. Usually a wrong or missing `.env` value (`JWT_SECRET`, `DATABASE_URL`). After editing `.env`: `docker compose up -d --force-recreate`. |
| Login says "Invalid credentials" | `ADMIN_EMAIL` / `ADMIN_PASSWORD` only create the admin the first time. If the password was changed in Settings (or `.env` changed later), the database keeps the old one. Reset it by deleting the admin row (`DELETE FROM admins;` in the Neon SQL editor) and recreating auth-service: `docker compose up -d --force-recreate auth-service`. |
| `relation "restaurants" does not exist` | Neon tables missing. Run the db-init command from section 6. |
| DB errors like `connection terminated` / SSL | `DATABASE_URL` must end with `?sslmode=require`. Neon free databases sleep; the first request after idle can take a few seconds. |
| Upload fails with `AccessDenied` / `NoSuchBucket` | Check `S3_BUCKET=menucloud-sameer`, `AWS_REGION=ap-southeast-2`, IAM keys, and that the IAM user may `s3:PutObject` and `s3:GetObject` on the bucket. |
| Uploaded image does not show | Images are served through `/api/menus/image/<id>` (redirect to a 5-minute S3 link). Check `docker compose logs menu-service`. |
| Display page does not update live | Press F12 -> Network, look for `/api/events/REST001` staying open. If not, check `docker compose logs realtime-service` and that `INTERNAL_API_KEY` is set (without it notifies fail; the display still updates by 10-second polling). |
| Upload "413 Request Entity Too Large" | Image over 10 MB. The limit is set in `gateway/routes.inc`. |
| Certbot fails ("Timeout during connect" / 404) | Port 80 must be open in the security group, the gateway must be running over HTTP, and `/var/www/certbot` must exist before the gateway starts (`docker compose up -d --force-recreate gateway`). |
| Gateway restarts with "cannot open /etc/letsencrypt/live/..." | You started the HTTPS file before getting the certificate. Run only `docker compose up -d` (HTTP) until Certbot succeeds, or check `DOMAIN` in `.env`. |
| `502 Bad Gateway` right after a deploy | A service is still starting. Wait for `(healthy)`. |
| Site stops after server reboot | Containers have `restart: unless-stopped` and Docker starts on boot, so it should return in about a minute. If not: `docker compose up -d`. |
| Disk full | `docker system prune -af` (removes unused images and build cache) and check `df -h`. |

**Cost safety (free plan):** stop (do not terminate) the instance when not demoing. Release the Elastic IP and delete the instance, the CloudWatch alarms and the IAM keys when the course is finished. Set a budget alert: Billing -> Budgets -> *Zero spend budget*.

---

## 11. Demo day checklist

**Before the demo (the day before and 30 min ahead)**
- [ ] Instance is **running**; Elastic IP attached; `ssh` works from your laptop (security group SSH = *My IP* on the venue Wi-Fi).
- [ ] `docker compose ps` shows everything `(healthy)`; CloudWatch alarm is `OK`, email subscription is confirmed.
- [ ] **Reset the data** so the new restaurant gets `REST001` (see below).
- [ ] Open the public URL once so Neon wakes up.
- [ ] Two browser windows (or a laptop and a phone) ready: Admin and Display. Two different menu images (jpg/png under 10 MB) on the desktop.
- [ ] Browser tabs open and logged in to: EC2 console (Sydney), Neon console, S3 bucket `menucloud-sameer`, CloudWatch.

### Reset the data on the EC2 server (`db:reset`)

`db:reset` deletes all restaurants and menus (`TRUNCATE ... RESTART IDENTITY CASCADE`), so the next restaurant is `REST001` again. The admin account is **kept**. With `--s3` it also deletes the menu images from the bucket. Do this before every rehearsal and before the real demo.

The server has no Node.js installed, so run the script inside the menu-service container (it already has the database and S3 libraries):

```bash
cd ~/menucloud
git pull        # make sure you have the latest scripts/db-reset.js
docker compose run --rm --no-deps -v "$PWD/scripts:/app/scripts:ro" menu-service node scripts/db-reset.js --s3
```

Expected output: `Deleted all restaurants and menus, counters reset. Admins kept: 1.` and `Deleted N image(s) from S3.` Leave out `--s3` to keep the images in S3 (only the database is reset). On your laptop the same thing is `npm run db:reset -- --s3`.

Reload the admin dashboard afterwards: the restaurant list must be empty.

### The 11 steps (official scenario)

| # | Step | What to do / say |
|---|------|------------------|
| 1 | Open the app using its cloud public URL | Open `https://YOUR-NAME.sslip.io` (or `http://YOUR_IP`) in the browser; point out it is not localhost, and the padlock. |
| 2 | Log in to the admin dashboard | Sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`. (JWT login via auth-service.) |
| 3 | Add a restaurant named "ABC Restaurant" | Dashboard -> Add restaurant -> name `ABC Restaurant` -> Save. |
| 4 | Show its generated ID `REST001` | Point at the code in the table / detail page. Codes are generated automatically by restaurant-service. |
| 5 | Upload the first menu image for REST001 | Open the restaurant -> drag in menu image 1 -> upload. It goes to S3 and the database. |
| 6 | Open `/display/REST001` in another browser or device | Phone or second window: `https://YOUR-NAME.sslip.io/display/REST001`. |
| 7 | Show the uploaded menu is displayed | The full-screen display shows image 1. |
| 8 | Upload a second, updated menu image | In the admin window, upload menu image 2 for REST001. |
| 9 | Show the display updates automatically without refresh | Do not touch the display window: it crossfades to image 2 (Server-Sent Events; 10-second polling is the fallback). Mention the history list shows both uploads. |
| 10 | Show the cloud VM, database and object storage resources | EC2 console (instance running, ap-southeast-2, Elastic IP) -> Neon console tables `restaurants` and `menus` -> S3 bucket `menucloud-sameer`, folder `menus/REST001/` with both images. |
| 11 | Show Docker containers and cloud monitoring | SSH in, run `docker compose ps` (all `healthy`) and `docker stats --no-stream`; then CloudWatch: CPU, `mem_used_percent`, status check and the alarms. |

If something goes wrong live: display not updating -> wait 10 seconds (polling) and show `docker compose logs realtime-service`; see section 10.

**Afterwards:** stop the instance (Actions -> Instance state -> Stop) if you will not need it again soon.
