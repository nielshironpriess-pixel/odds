import { json, session } from '../lib/auth.js';
import { read, write } from '../lib/store.js';

const file = s => `profiler/${s.id}/portefolje.json`;

export async function GET(req) {
  const s = await session(req);
  return s ? json({ state: await read(file(s)) }) : json({ error: 'not_granted' }, 401);
}

export async function PUT(req) {
  const s = await session(req);
  if (!s) return json({ error: 'not_granted' }, 401);
  const text = await req.text();
  if (text.length > 900_000) return json({ error: 'too_large' }, 413);
  let state;
  try { state = JSON.parse(text); } catch { return json({ error: 'bad_json' }, 400); }
  if (state?.v !== 2 || !Array.isArray(state.trades)) return json({ error: 'bad_state' }, 400);
  await write(file(s), state);
  return json({ ok: true });
}
