import { allowed, codeStrong, json } from '../lib/auth.js';
import { redis, redisReady } from '../lib/redis.js';

const KEY = 'medvind:state';

export async function GET(req) {
  if (!redisReady() || !codeStrong() || !await allowed(req)) return json({ error: 'not_granted' }, 401);
  const saved = await redis('GET', KEY);
  return json({ state: saved ? JSON.parse(saved) : null });
}

export async function PUT(req) {
  if (!redisReady() || !codeStrong() || !await allowed(req)) return json({ error: 'not_granted' }, 401);
  const text = await req.text();
  if (text.length > 900_000) return json({ error: 'too_large' }, 413);
  let state;
  try { state = JSON.parse(text); } catch { return json({ error: 'bad_json' }, 400); }
  if (state?.v !== 2 || !Array.isArray(state.trades)) return json({ error: 'bad_state' }, 400);
  await redis('SET', KEY, text);
  return json({ ok: true });
}
