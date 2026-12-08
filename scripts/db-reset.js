// Deletes ALL restaurants and menus and restarts their ID counters, so the next
// restaurant is REST001 again. The admin account is kept.
// Usage: npm run db:reset              (database only)
//        npm run db:reset -- --s3      (also delete the menu images from S3)
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const { Client } = require('pg');

async function deleteFromS3(keys) {
  // The AWS SDK is installed in menu-service: load it from there on a laptop,
  // or directly when this script runs inside the menu-service container (EC2).
  let sdk;
  try {
    sdk = require(path.join(__dirname, '..', 'services', 'menu-service', 'node_modules', '@aws-sdk', 'client-s3'));
  } catch {
    sdk = require('@aws-sdk/client-s3');
  }
  const { S3Client, DeleteObjectsCommand } = sdk;
  const s3 = new S3Client({ region: process.env.AWS_REGION });
  for (let i = 0; i < keys.length; i += 1000) { // S3 allows 1000 keys per request
    const batch = keys.slice(i, i + 1000).map((Key) => ({ Key }));
    await s3.send(new DeleteObjectsCommand({ Bucket: process.env.S3_BUCKET, Delete: { Objects: batch } }));
  }
}

async function main() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set in .env');
  const withS3 = process.argv.includes('--s3');
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_URL.includes('localhost') ? false : { rejectUnauthorized: false },
  });
  await client.connect();

  // Remember the image keys before the rows disappear.
  const keys = (await client.query('SELECT s3_key FROM menus WHERE s3_key IS NOT NULL')).rows.map((r) => r.s3_key);

  await client.query('TRUNCATE restaurants, menus RESTART IDENTITY CASCADE');
  const admins = (await client.query('SELECT COUNT(*)::int AS n FROM admins')).rows[0].n;
  await client.end();
  console.log(`Deleted all restaurants and menus, counters reset. Admins kept: ${admins}.`);

  if (withS3) {
    await deleteFromS3(keys);
    console.log(`Deleted ${keys.length} image(s) from S3.`);
  } else {
    console.log(`${keys.length} image(s) left in S3 (run with "-- --s3" to delete them).`);
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
