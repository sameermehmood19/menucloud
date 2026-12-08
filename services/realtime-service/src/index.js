// realtime-service: Server-Sent Events. One open stream per display page.
const path = require('path');
// Load the root .env when running locally (ignored silently inside Docker,
// where docker-compose already injects the variables).
require('dotenv').config({ path: path.join(__dirname, '..', '..', '..', '.env') });

const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const { notFound, errorHandler } = require('./middleware/errors');

const app = express();
app.use(cors());
app.use(express.json());

// code (e.g. "REST001") -> Set of open response objects
const clients = new Map();
const CODE_RE = /^REST\d{3,}$/;

app.get('/health', (req, res) => res.json({ service: 'realtime-service', status: 'ok' }));
// Same check, reachable through the gateway as /api/events/health
app.get('/events/health', (req, res) => res.json({ service: 'realtime-service', status: 'ok' }));

// GET /events/:code -> SSE stream (public: display pages are not logged in)
app.get('/events/:code', (req, res) => {
  const code = req.params.code.toUpperCase();
  if (!CODE_RE.test(code)) return res.status(400).json({ error: 'Restaurant code looks like REST001.' });

  res.set({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no', // tells Nginx not to buffer this stream
  });
  res.flushHeaders();
  res.write('retry: 5000\n'); // browser reconnects after 5 s if the stream drops
  res.write(`event: connected\ndata: ${JSON.stringify({ code })}\n\n`);

  if (!clients.has(code)) clients.set(code, new Set());
  clients.get(code).add(res);

  req.on('close', () => {
    const set = clients.get(code);
    if (!set) return;
    set.delete(res);
    if (set.size === 0) clients.delete(code);
  });
});

// POST /notify { code }  -> INTERNAL ONLY (services call it directly, never via the gateway)
app.post('/notify', (req, res) => {
  const expected = process.env.INTERNAL_API_KEY;
  if (!expected) return res.status(503).json({ error: 'INTERNAL_API_KEY is not configured on the server.' });

  const given = Buffer.from(String(req.headers['x-internal-key'] || ''));
  const wanted = Buffer.from(expected);
  if (given.length !== wanted.length || !crypto.timingSafeEqual(given, wanted)) {
    return res.status(401).json({ error: 'Invalid or missing x-internal-key header.' });
  }

  const code = typeof req.body.code === 'string' ? req.body.code.toUpperCase() : '';
  if (!CODE_RE.test(code)) return res.status(400).json({ error: '"code" is required, e.g. "REST001".' });

  // Only the displays watching this restaurant get the event.
  const targets = clients.get(code) || new Set();
  const message = `event: menu-updated\ndata: ${JSON.stringify({ code, at: new Date().toISOString() })}\n\n`;
  targets.forEach((client) => client.write(message));
  res.json({ code, delivered: targets.size });
});

// A comment line every 25 s keeps proxies from closing idle streams.
setInterval(() => {
  clients.forEach((set) => set.forEach((client) => client.write(': heartbeat\n\n')));
}, 25000);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 4004;
app.listen(PORT, () => console.log('realtime-service listening on ' + PORT));
