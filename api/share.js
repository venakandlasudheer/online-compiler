import { randomBytes } from 'node:crypto';
import { db, tooMany } from '../lib/db.js';

const LANGS = ['c', 'cpp', 'java', 'python', 'csharp'];

export default async function handler(req, res) {
  if (req.method === 'GET') {
    const id = String(req.query.id || '');
    if (!/^[0-9a-f]{10}$/.test(id)) return res.status(400).json({ error: 'Bad link' });
    const [rows] = await db.execute('SELECT language, code, stdin FROM compiler_snippets WHERE id = ?', [id]);
    return rows[0] ? res.status(200).json(rows[0]) : res.status(404).json({ error: 'Program not found' });
  }
  if (req.method !== 'POST') return res.status(405).end();

  const { language, code, stdin } = req.body || {};
  if (!LANGS.includes(language) || typeof code !== 'string' || !code.trim() || code.length > 65536 || String(stdin ?? '').length > 10000)
    return res.status(400).json({ error: 'Nothing to share yet' });
  if (await tooMany(req, 6)) return res.status(429).json({ error: 'Too many requests. Wait a minute.' });

  const id = randomBytes(5).toString('hex');
  await db.execute('INSERT INTO compiler_snippets (id, language, code, stdin) VALUES (?, ?, ?, ?)', [id, language, code, String(stdin ?? '')]);
  res.status(200).json({ id });
}
