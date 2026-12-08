const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const { wrap } = require('../middleware/errors');

const router = express.Router();

// POST /login  { email, password } -> { token, admin }
router.post('/login', wrap(async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
    return res.status(400).json({ error: 'Both "email" and "password" are required.' });
  }

  const { rows } = await db.query('SELECT id, email, password_hash FROM admins WHERE email = $1', [email.trim().toLowerCase()]);
  const admin = rows[0];
  // Same message for unknown email and wrong password, so attackers learn nothing.
  const ok = admin && (await bcrypt.compare(password, admin.password_hash));
  if (!ok) return res.status(401).json({ error: 'Invalid email or password.' });

  const token = jwt.sign({ sub: admin.id, email: admin.email }, process.env.JWT_SECRET, { algorithm: 'HS256', expiresIn: '8h' });
  res.json({ token, expiresIn: '8h', admin: { id: admin.id, email: admin.email } });
}));

// GET /verify  (Authorization: Bearer <token>) -> { valid: true, admin }
router.get('/verify', requireAuth, (req, res) => {
  res.json({ valid: true, admin: { id: req.admin.sub, email: req.admin.email } });
});

module.exports = router;
