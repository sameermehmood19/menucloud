# Shared by the HTTP and HTTPS server blocks. Each /api/<name>/ prefix is stripped
# (the trailing "/" on proxy_pass does that) before reaching the service.
location /api/auth/ {
  proxy_pass http://auth-service:4001/;
  proxy_set_header Host $host;
  proxy_set_header X-Forwarded-Proto $scheme;
  proxy_set_header X-Real-IP $remote_addr;
}

location /api/restaurants/ {
  proxy_pass http://restaurant-service:4002/;
  proxy_set_header Host $host;
  proxy_set_header X-Forwarded-Proto $scheme;
  proxy_set_header X-Real-IP $remote_addr;
}

location /api/menus/ {
  client_max_body_size 10m;   # menu image uploads (service limit is 10 MB)
  proxy_pass http://menu-service:4003/;
  proxy_set_header Host $host;
  proxy_set_header X-Forwarded-Proto $scheme;
  proxy_set_header X-Real-IP $remote_addr;
}

# Server-Sent Events: must not be buffered, compressed or closed early.
# /api/events/REST001 -> /events/REST001. /notify is never exposed.
location /api/events/ {
  proxy_pass http://realtime-service:4004/events/;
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
  proxy_pass http://frontend:80;
  proxy_set_header Host $host;
}
