import { allowed, codeStrong, json } from '../lib/auth.js';
import { load, store, storeReady } from '../lib/store.js';

const open = async req => storeReady() && codeStrong() && await allowed(req);

export async function GET(req) {
  if (!await open(req)) return json({ error: 'not_granted' }, 401);
  return json({ state: await load() });
}

export async function PUT(req) {
  if (!await open(req)) return json({ error: 'not_granted' }, 401);
  const text = await req.text();
  if (text.length > 900_000) return json({ error: 'too_large' }, 413);
  let state;
  try { state = JSON.parse(text); } catch { return json({ error: 'bad_json' }, 400); }
  if (state?.v !== 2 || !Array.isArray(state.trades)) return json({ error: 'bad_state' }, 400);
  await store(text);
  return json({ ok: true });
}
