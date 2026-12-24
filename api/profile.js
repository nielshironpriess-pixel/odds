import { create, json, login, logout, session } from '../lib/auth.js';
import { anyProfile, storeReady } from '../lib/store.js';

export async function GET(req) {
  if (!storeReady()) return json({ store: false });
  const s = await session(req);
  return json({ store: true, name: s?.profile.name ?? null, claude: Boolean(s && process.env.ANTHROPIC_API_KEY) });
}

export async function POST(req) {
  if (!storeReady()) return json({ error: 'no_store' }, 503);
  const body = await req.json().catch(() => null);
  if (body?.action === 'needs_code') return json({ code: await anyProfile() });
  if (body?.action === 'create') return create(body);
  if (body?.action === 'login') return login(body);
  if (body?.action === 'logout') return logout(req);
  return json({ error: 'bad_request' }, 400);
}
