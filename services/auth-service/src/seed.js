const bcrypt = require('bcryptjs');
const db = require('./db');

// Creates the admin from ADMIN_EMAIL / ADMIN_PASSWORD if it does not exist yet.
// An existing admin is left alone, so a password changed in Settings survives restarts.
async function seedAdmin() {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env');

  const hash = await bcrypt.hash(password, 10);
  await db.query(
    `INSERT INTO admins (email, password_hash) VALUES ($1, $2)
     ON CONFLICT (email) DO NOTHING`,
    [email, hash]
  );
  console.log('Admin account ready: ' + email);
}

// Retries so the service still comes up if the database is not ready yet.
async function seedWithRetry() {
  try {
    await seedAdmin();
  } catch (err) {
    console.error('Admin seed failed (' + err.message + '), retrying in 5s');
    setTimeout(seedWithRetry, 5000);
  }
}

module.exports = { seedWithRetry };
