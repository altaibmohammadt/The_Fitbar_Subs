import { Pool } from 'pg';

const globalForPg = globalThis as unknown as {
  fitbarPgPool?: Pool;
};

const pool =
  globalForPg.fitbarPgPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL || process.env.MONGODB_URI,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
    max: Number(process.env.DB_POOL_MAX) || 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPg.fitbarPgPool = pool;
}

export const query = async (text: string, params?: any[]) => {
  const start = Date.now();
  const res = await pool.query(text, params);
  if (process.env.NODE_ENV !== 'production') {
    const duration = Date.now() - start;
    console.log('executed query', { text, duration, rows: res.rowCount });
  }
  return res;
};

export default pool;
