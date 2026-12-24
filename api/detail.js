import { detail, SYMBOL } from '../lib/yahoo.js';
import { json } from '../lib/auth.js';

export async function GET(req) {
  const s = (new URL(req.url).searchParams.get('s') || '').toUpperCase();
  if (!SYMBOL.test(s)) return json({ error: 'bad_symbol' }, 400);
  return json(await detail(s), 200, { 'cache-control': 'public, s-maxage=120, stale-while-revalidate=600' });
}
