import { quotes, SYMBOL } from '../lib/yahoo.js';
import { json } from '../lib/auth.js';

export async function GET(req) {
  const list = [...new Set((new URL(req.url).searchParams.get('s') || '').toUpperCase().split(',').filter(s => SYMBOL.test(s)))].slice(0, 30);
  if (!list.length) return json({ error: 'no_symbols' }, 400);
  const data = await quotes(list);
  if (!Object.keys(data.items).length) return json({ error: 'source_down' }, 502);
  return json(data, 200, { 'cache-control': 'public, s-maxage=300, stale-while-revalidate=600' });
}
