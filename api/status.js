import { allowed, codeReady, codeStrong, json } from '../lib/auth.js';
import { storeReady } from '../lib/store.js';

export async function GET(req) {
  const ok = await allowed(req);
  return json({ ready: codeReady(), ok, claude: Boolean(process.env.ANTHROPIC_API_KEY), strong: ok && codeStrong(), store: storeReady(), sync: ok && storeReady() && codeStrong() });
}
