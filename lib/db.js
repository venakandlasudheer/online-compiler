import mysql from 'mysql2/promise';

export const db = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: process.env.DB_SSL === 'false' ? undefined : { minVersion: 'TLSv1.2' },
  connectionLimit: 3,
});

// Rate limit per visitor (IP address). Returns true when the limit is reached.
export async function tooMany(req, max) {
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim().slice(0, 45) || 'unknown';
  const [[{ n }]] = await db.execute(
    'SELECT COUNT(*) AS n FROM compiler_runs WHERE ip = ? AND at > NOW() - INTERVAL 1 MINUTE', [ip]);
  if (n >= max) return true;
  await db.execute('INSERT INTO compiler_runs (ip) VALUES (?)', [ip]);
  if (Math.random() < 0.05) await db.query('DELETE FROM compiler_runs WHERE at < NOW() - INTERVAL 1 DAY');
  return false;
}
