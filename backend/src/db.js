const fs = require('node:fs');
const { Pool } = require('pg');

function readSecret(name) {
  const pathname = process.env[`${name}_FILE`];
  if (pathname) return fs.readFileSync(pathname, 'utf8').trim();
  const value = process.env[name];
  if (!value) throw new Error(`Falta secreto ${name} o ${name}_FILE`);
  return value;
}

const pool = new Pool({
  host: process.env.DB_HOST || 'db',
  port: Number(process.env.DB_PORT || 5432),
  database: process.env.DB_NAME || 'lmsdb',
  user: process.env.DB_USER || 'lms',
  password: readSecret('DB_PASSWORD'),
  max: 12,
  idleTimeoutMillis: 20000,
  connectionTimeoutMillis: 4000
});

module.exports = { pool, readSecret };
