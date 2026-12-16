import { tooMany } from '../lib/db.js';

// OnlineCompiler.io compiler ids
export const COMPILER = { c: 'gcc-15', cpp: 'g++-15', java: 'openjdk-25', python: 'python-3.14', csharp: 'dotnet-csharp-10' };

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  if (!process.env.COMPILER_API_KEY) return res.status(500).json({ error: 'Compiler is not set up (COMPILER_API_KEY missing)' });

  const { language, code, stdin } = req.body || {};
  if (!COMPILER[language] || typeof code !== 'string' || !code.trim() || code.length > 65536 || String(stdin ?? '').length > 10000)
    return res.status(400).json({ error: 'Choose a language and write some code (64 KB at most)' });
  try {
    if (await tooMany(req, 6)) return res.status(429).json({ error: 'Too many runs. Wait a minute and try again.' });
  } catch (error) {
    console.error('Run rate-limit database error:', error.code || error.message);
    return res.status(503).json({ error: 'The run service is temporarily unavailable because its rate-limit database cannot be reached.' });
  }

  let r;
  try {
    r = await fetch('https://api.onlinecompiler.io/api/run-code-sync/', {
      method: 'POST',
      headers: { Authorization: process.env.COMPILER_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ compiler: COMPILER[language], code, input: String(stdin ?? ''), time_limit: 10 }),
      signal: AbortSignal.timeout(30000),
    });
  } catch (error) {
    console.error('Compiler service request error:', error.cause?.code || error.name || error.message);
    return res.status(502).json({ error: 'The compiler service could not be reached. Please try again.' });
  }
  if (r.status === 401 || r.status === 403) return res.status(502).json({ error: 'The compiler API key was refused. Check COMPILER_API_KEY.' });
  if (r.status === 429) return res.status(429).json({ error: 'The compiler is busy. Try again in a moment.' });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) return res.status(502).json({ error: d.error || `Compiler service error (${r.status})` });

  const ok = d.exit_code === 0;
  const status = ok ? 'Accepted'
    : d.exit_code === 124 ? 'Time limit exceeded'
    : d.exit_code === 137 ? 'Memory limit exceeded'
    : `Error (exit code ${d.exit_code})`;
  res.status(200).json({
    status, ok, stdout: d.output || '', stderr: d.error || '', compile: '', message: '',
    time: d.time, memory: Number(d.memory) || 0 });
}
