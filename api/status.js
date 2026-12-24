import { allowed, codeReady, codeStrong, json } from '../lib/auth.js';
import { redisReady } from '../lib/redis.js';

export async function GET(req) {
  return json({ ready: codeReady(), ok: await allowed(req), claude: Boolean(process.env.ANTHROPIC_API_KEY), sync: redisReady() && codeStrong() });
}
