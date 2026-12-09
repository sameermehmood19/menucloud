# Shared by the HTTP and HTTPS server blocks (included at server level).
#
# Re-resolve container names with Docker's DNS every 10 s. Without this nginx looks the
# names up once at start and keeps the old IPs after `docker compose up --build`
# recreates a service container, which causes 502 errors.
# Because of that, every proxy_pass below uses a variable (nginx only re-resolves names that
# are in variables). A proxy_pass with a variable does not strip the location prefix by itself,
# so each location rewrites the path explicitly:  /api/<name>/x  ->  /x
resolver 127.0.0.11 valid=10s ipv6=off;

location /api/auth/ {
  set $auth_upstream http://auth-service:4001;
  rewrite ^/api/auth/(.*)$ /$1 break;
  proxy_pass $auth_upstream;
  proxy_set_header Host $host;
  proxy_set_header X-Forwarded-Proto $scheme;
  proxy_set_header X-Real-IP $remote_addr;
}

location /api/restaurants/ {
  set $restaurant_upstream http://restaurant-service:4002;
  rewrite ^/api/restaurants/(.*)$ /$1 break;
  proxy_pass $restaurant_upstream;
  proxy_set_header Host $host;
  proxy_set_header X-Forwarded-Proto $scheme;
  proxy_set_header X-Real-IP $remote_addr;
}

location /api/menus/ {
  client_max_body_size 10m;   # menu image uploads (service limit is 10 MB)
  set $menu_upstream http://menu-service:4003;
  rewrite ^/api/menus/(.*)$ /$1 break;
  proxy_pass $menu_upstream;
  proxy_set_header Host $host;
  proxy_set_header X-Forwarded-Proto $scheme;
  proxy_set_header X-Real-IP $remote_addr;
}

# Server-Sent Events: must not be buffered, compressed or closed early.
# /api/events/REST001 -> /events/REST001. /notify is never exposed.
location /api/events/ {
  set $realtime_upstream http://realtime-service:4004;
  rewrite ^/api/events/(.*)$ /events/$1 break;
  proxy_pass $realtime_upstream;
  proxy_http_version 1.1;
  proxy_set_header Connection "";
  proxy_set_header Host $host;
  proxy_buffering off;
  proxy_cache off;
  gzip off;
  proxy_read_timeout 1h;
  proxy_send_timeout 1h;
  chunked_transfer_encoding off;
  add_header X-Accel-Buffering no;
}

location / {
  set $frontend_upstream http://frontend:80;
  proxy_pass $frontend_upstream;   # no rewrite: the path is passed through unchanged
  proxy_set_header Host $host;
}
