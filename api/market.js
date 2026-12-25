import { market, SYMBOL } from '../lib/yahoo.js';
import { json } from '../lib/auth.js';

export async function GET(req) {
  const q = new URL(req.url).searchParams, weekly = q.get('w') === 'weekly';
  const isins = [...new Set((q.get('x') || '').split(',').filter(i => /^[A-Z]{2}[A-Z0-9]{10}$/.test(i)))].sort().slice(0, 50);
  const symbols = [...new Set((q.get('y') || '').split(',').filter(s => SYMBOL.test(s)))].sort().slice(0, 50);
  const { count, wanted, data } = await market(weekly, isins, symbols);
  if (count < wanted * .8) return json({ error: 'source_down' }, 502);
  return json(data, 200, { 'cache-control': weekly ? 'public, s-maxage=43200, stale-while-revalidate=86400' : 'public, s-maxage=300, stale-while-revalidate=600' });
}
