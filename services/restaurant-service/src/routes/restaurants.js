const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const { wrap } = require('../middleware/errors');

const router = express.Router();

// ---------- helpers ----------
const httpError = (status, message) => Object.assign(new Error(message), { status });
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) throw httpError(400, 'Restaurant id must be a positive integer.');
  return id;
}

// Validates the body for create / update. Returns clean values.
function validateRestaurant(body = {}) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name || name.length > 100) throw httpError(400, '"name" is required (1-100 characters).');

  const location = body.location == null ? null : String(body.location).trim();
  if (location && location.length > 200) throw httpError(400, '"location" must be at most 200 characters.');

  const email = body.email == null ? null : String(body.email).trim();
  if (email && (!EMAIL_RE.test(email) || email.length > 200)) throw httpError(400, '"email" is not a valid email address.');

  return { name, location: location || null, email: email || null };
}

// Restaurant row + info about its currently active menu (used by the admin list).
const SELECT_WITH_MENU = `
  SELECT r.id, r.code, r.name, r.location, r.email, r.is_active, r.created_at,
         m.image_url AS menu_image_url, m.uploaded_at AS menu_updated_at
  FROM restaurants r
  LEFT JOIN menus m ON m.restaurant_id = r.id AND m.is_active = true`;

// ---------- public (no login): used by the display page ----------
// GET /public/:code -> { code, name, is_active, menu: { image_url, uploaded_at } | null }
router.get('/public/:code', wrap(async (req, res) => {
  const code = req.params.code.toUpperCase();
  if (!/^REST\d{3,}$/.test(code)) throw httpError(400, 'Restaurant code looks like REST001.');

  const { rows } = await db.query(`${SELECT_WITH_MENU} WHERE r.code = $1`, [code]);
  const r = rows[0];
  if (!r) throw httpError(404, `Restaurant ${code} not found.`);

  // An inactive subscription hides the menu.
  const menu = r.is_active && r.menu_image_url
    ? { image_url: r.menu_image_url, uploaded_at: r.menu_updated_at }
    : null;
  res.json({ code: r.code, name: r.name, is_active: r.is_active, menu });
}));

// ---------- admin routes (JWT required) ----------
router.use(requireAuth);

// GET /  -> list all restaurants
router.get('/', wrap(async (req, res) => {
  const { rows } = await db.query(`${SELECT_WITH_MENU} ORDER BY r.id`);
  res.json(rows);
}));

// POST /  { name, location?, email? } -> creates the restaurant with the next code
router.post('/', wrap(async (req, res) => {
  const { name, location, email } = validateRestaurant(req.body);
  // Take the next serial id first, then build REST001-style code from it, in one statement.
  const { rows } = await db.query(
    `WITH next AS (SELECT nextval(pg_get_serial_sequence('restaurants', 'id')) AS id)
     INSERT INTO restaurants (id, code, name, location, email)
     SELECT id, 'REST' || lpad(id::text, 3, '0'), $1, $2, $3 FROM next
     RETURNING *`,
    [name, location, email]
  );
  res.status(201).json(rows[0]);
}));

// GET /activity -> recent events, newest first (for the Activity page).
// Built from existing data: created_at, menus.uploaded_at, subscription_changed_at.
router.get('/activity', wrap(async (req, res) => {
  const { rows } = await db.query(
    `SELECT * FROM (
       SELECT 'restaurant_created' AS type, r.id AS restaurant_id, r.code, r.name, r.created_at AS at
       FROM restaurants r
       UNION ALL
       SELECT CASE WHEN EXISTS (SELECT 1 FROM menus o WHERE o.restaurant_id = m.restaurant_id AND o.id < m.id)
                   THEN 'menu_replaced' ELSE 'menu_uploaded' END,
              r.id, r.code, r.name, m.uploaded_at
       FROM menus m JOIN restaurants r ON r.id = m.restaurant_id
       UNION ALL
       SELECT CASE WHEN r.is_active THEN 'subscription_activated' ELSE 'subscription_paused' END,
              r.id, r.code, r.name, r.subscription_changed_at
       FROM restaurants r WHERE r.subscription_changed_at IS NOT NULL
     ) events
     ORDER BY at DESC LIMIT 100`
  );
  res.json(rows);
}));

// GET /:id
router.get('/:id', wrap(async (req, res) => {
  const { rows } = await db.query(`${SELECT_WITH_MENU} WHERE r.id = $1`, [parseId(req.params.id)]);
  if (!rows[0]) throw httpError(404, 'Restaurant not found.');
  res.json(rows[0]);
}));

// PUT /:id  { name, location?, email? }
router.put('/:id', wrap(async (req, res) => {
  const id = parseId(req.params.id);
  const { name, location, email } = validateRestaurant(req.body);
  const { rows } = await db.query(
    'UPDATE restaurants SET name = $1, location = $2, email = $3 WHERE id = $4 RETURNING *',
    [name, location, email, id]
  );
  if (!rows[0]) throw httpError(404, 'Restaurant not found.');
  res.json(rows[0]);
}));

// PATCH /:id/subscription  { is_active?: boolean }  (no body = flip the current value)
router.patch('/:id/subscription', wrap(async (req, res) => {
  const id = parseId(req.params.id);
  const wanted = req.body && req.body.is_active;
  if (wanted !== undefined && typeof wanted !== 'boolean') throw httpError(400, '"is_active" must be true or false.');

  const { rows } = await db.query(
    'UPDATE restaurants SET is_active = COALESCE($1::boolean, NOT is_active), subscription_changed_at = now() WHERE id = $2 RETURNING *',
    [wanted === undefined ? null : wanted, id]
  );
  if (!rows[0]) throw httpError(404, 'Restaurant not found.');
  res.json(rows[0]);
}));

// DELETE /:id  (menu rows are removed too; files stay in S3)
router.delete('/:id', wrap(async (req, res) => {
  const { rowCount } = await db.query('DELETE FROM restaurants WHERE id = $1', [parseId(req.params.id)]);
  if (!rowCount) throw httpError(404, 'Restaurant not found.');
  res.status(204).end();
}));

module.exports = router;
