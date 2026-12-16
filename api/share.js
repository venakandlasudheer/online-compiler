import { randomBytes } from 'node:crypto';
import { db, tooMany } from '../lib/db.js';

const LANGS = ['c', 'cpp', 'java', 'python', 'csharp'];

export default async function handler(req, res) {
  if (req.method === 'GET') {
    const id = String(req.query.id || '');
    if (!/^[0-9a-f]{10}$/.test(id)) return res.status(400).json({ error: 'Bad link' });
    try {
      const [rows] = await db.execute('SELECT language, code, stdin FROM compiler_snippets WHERE id = ?', [id]);
      return rows[0] ? res.status(200).json(rows[0]) : res.status(404).json({ error: 'Program not found' });
    } catch (error) {
      console.error('Share lookup database error:', error.code || error.message);
      return res.status(503).json({ error: 'Sharing is temporarily unavailable because its database cannot be reached.' });
    }
  }
  if (req.method !== 'POST') return res.status(405).end();

  const { language, code, stdin } = req.body || {};
  if (!LANGS.includes(language) || typeof code !== 'string' || !code.trim() || code.length > 65536 || String(stdin ?? '').length > 10000)
    return res.status(400).json({ error: 'Nothing to share yet' });
  try {
    if (await tooMany(req, 6)) return res.status(429).json({ error: 'Too many requests. Wait a minute.' });
  } catch (error) {
    console.error('Share rate-limit database error:', error.code || error.message);
    return res.status(503).json({ error: 'Sharing is temporarily unavailable because its rate-limit database cannot be reached.' });
  }

  const id = randomBytes(5).toString('hex');
  try {
    await db.execute('INSERT INTO compiler_snippets (id, language, code, stdin) VALUES (?, ?, ?, ?)', [id, language, code, String(stdin ?? '')]);
  } catch (error) {
    console.error('Share save database error:', error.code || error.message);
    return res.status(503).json({ error: 'Sharing is temporarily unavailable because the snippet could not be saved.' });
  }
  res.status(200).json({ id });
}
