import { search } from '../lib/yahoo.js';
import { json } from '../lib/auth.js';

export async function GET(req) {
  const q = (new URL(req.url).searchParams.get('q') || '').trim().slice(0, 60);
  if (q.length < 2) return json([]);
  try { return json(await search(q), 200, { 'cache-control': 'public, s-maxage=86400' }); } catch { return json({ error: 'source_down' }, 502); }
}
