// Runs db/init.sql against DATABASE_URL (e.g. a Neon database). Usage: npm run db:init
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const { Client } = require('pg');

async function main() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set in .env');
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_URL.includes('localhost') ? false : { rejectUnauthorized: false },
  });
  await client.connect();
  await client.query(fs.readFileSync(path.join(__dirname, '..', 'db', 'init.sql'), 'utf8'));
  await client.end();
  console.log('db/init.sql applied.');
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
