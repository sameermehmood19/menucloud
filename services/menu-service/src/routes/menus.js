const crypto = require('crypto');
const express = require('express');
const multer = require('multer');
const db = require('../db');
const s3 = require('../s3');
const { notifyMenuUpdated } = require('../notify');
const { requireAuth } = require('../middleware/auth');
const { wrap } = require('../middleware/errors');

const router = express.Router();
const httpError = (status, message) => Object.assign(new Error(message), { status });

function parseId(value, label) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) throw httpError(400, `${label} must be a positive integer.`);
  return id;
}

// multer keeps the uploaded file in memory (req.file.buffer): max 10 MB, jpg/png only.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (['image/jpeg', 'image/png'].includes(file.mimetype)) return cb(null, true);
    cb(httpError(400, 'Only JPG and PNG images are allowed.'));
  },
});

// The first bytes of a file reveal its real type (the mimetype can be faked).
function detectType(buf) {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: 'jpg', mime: 'image/jpeg' };
  if (buf.length > 4 && buf.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) return { ext: 'png', mime: 'image/png' };
  return null;
}

// ---------- public: stable image link ----------
// GET /image/:menuId -> 302 redirect to a fresh pre-signed S3 URL.
// This path is what gets stored in menus.image_url, so it never expires.
router.get('/image/:menuId', wrap(async (req, res) => {
  const { rows } = await db.query('SELECT s3_key FROM menus WHERE id = $1', [parseId(req.params.menuId, 'Menu id')]);
  if (!rows[0]) throw httpError(404, 'Menu image not found.');
  res.set('Cache-Control', 'no-store');
  res.redirect(302, await s3.presignedUrl(rows[0].s3_key));
}));

// ---------- admin routes (JWT required) ----------
// GET /info -> where the menu images are stored (shown on the Settings page)
router.get('/info', requireAuth, (req, res) => {
  res.json({ bucket: process.env.S3_BUCKET || null, region: process.env.AWS_REGION || 'ap-southeast-2' });
});

// POST /:restaurantId/upload   multipart form, field "image"
router.post('/:restaurantId/upload', requireAuth, upload.single('image'), wrap(async (req, res) => {
  const restaurantId = parseId(req.params.restaurantId, 'Restaurant id');
  if (!req.file) throw httpError(400, 'No file received. Send a multipart form with the field "image".');
  const type = detectType(req.file.buffer);
  if (!type) throw httpError(400, 'File content is not a valid JPG or PNG image.');

  const found = await db.query('SELECT id, code FROM restaurants WHERE id = $1', [restaurantId]);
  const restaurant = found.rows[0];
  if (!restaurant) throw httpError(404, 'Restaurant not found.');

  // 1) upload to S3 (private bucket)
  const key = `menus/${restaurant.code}/${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${type.ext}`;
  await s3.uploadImage(key, req.file.buffer, type.mime);

  // 2) old menu becomes inactive, new one is saved as active (all or nothing)
  const client = await db.connect();
  let menu;
  try {
    await client.query('BEGIN');
    await client.query('UPDATE menus SET is_active = false WHERE restaurant_id = $1 AND is_active = true', [restaurantId]);
    const result = await client.query(
      `WITH next AS (SELECT nextval(pg_get_serial_sequence('menus', 'id')) AS id)
       INSERT INTO menus (id, restaurant_id, s3_key, image_url, is_active)
       SELECT id, $1, $2, '/api/menus/image/' || id, true FROM next
       RETURNING id, restaurant_id, image_url, is_active, uploaded_at`,
      [restaurantId, key]
    );
    menu = result.rows[0];
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  // 3) tell the display pages
  const notified = await notifyMenuUpdated(restaurant.code);
  res.status(201).json({ menu, restaurant_code: restaurant.code, notified });
}));

// GET /:restaurantId/history -> all menus, newest first
router.get('/:restaurantId/history', requireAuth, wrap(async (req, res) => {
  const restaurantId = parseId(req.params.restaurantId, 'Restaurant id');
  const found = await db.query('SELECT code FROM restaurants WHERE id = $1', [restaurantId]);
  if (!found.rows[0]) throw httpError(404, 'Restaurant not found.');

  const { rows } = await db.query(
    `SELECT id, image_url, is_active, uploaded_at FROM menus
     WHERE restaurant_id = $1 ORDER BY uploaded_at DESC, id DESC`,
    [restaurantId]
  );
  res.json({ restaurant_code: found.rows[0].code, last_updated: rows[0] ? rows[0].uploaded_at : null, menus: rows });
}));

module.exports = router;
