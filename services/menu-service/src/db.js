// One shared connection pool. DATABASE_URL comes from .env (Neon) or docker-compose.
const { Pool } = require('pg');

module.exports = new Pool({ connectionString: process.env.DATABASE_URL });
