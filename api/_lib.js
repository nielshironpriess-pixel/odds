// Fælles hjælpere til Odds' API: Claude-kald med web search, JSON-udtræk og adgangskode.
import Anthropic from '@anthropic-ai/sdk';

export const MODEL = 'claude-sonnet-5-5';
export const QUICK = 'claude-haiku-5-5';
export const SEARCH = (n) => [{ type: 'web_search_20260209', name: 'web_search', max_uses: n }];

// Valgfri adgangskode: sæt APP_KODE i Vercel, så kan kun dem der kender koden bruge (og betale for) Claude.
export function allowed(req) {
  const code = process.env.APP_KODE;
  if (!code) return true;
  const got = String(req.query?.k || req.headers['x-odds-kode'] || '');
  return got === code;
}

export function guard(req, res) {
  if (!process.env.ANTHROPIC_API_KEY) { res.status(503).json({ error: 'ANTHROPIC_API_KEY mangler i Vercel' }); return false; }
  if (!allowed(req)) { res.status(401).json({ error: 'Forkert kode' }); return false; }
  return true;
}

export function lastJson(text) {
  const t = String(text || '');
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/);
  const tries = [];
  if (fence) tries.push(fence[1]);
  for (const [o, c] of [['{', '}'], ['[', ']']]) {
    const s = t.indexOf(o), e = t.lastIndexOf(c);
    if (s >= 0 && e > s) tries.push(t.slice(s, e + 1));
    const s2 = t.lastIndexOf(o);
    if (s2 >= 0 && e > s2) tries.push(t.slice(s2, e + 1));
  }
  for (const x of tries) { try { return JSON.parse(x); } catch { /* næste */ } }
  return null;
}

// Ét kald til Claude. Server-værktøjer (web search) kan pause turen; så sender vi svaret tilbage, og Claude fortsætter.
export async function ask(prompt, { model = MODEL, tools, effort = 'medium', maxTokens = 16000, messages } = {}) {
  const client = new Anthropic();
  const base = messages || [{ role: 'user', content: prompt }];
  const params = { model, max_tokens: maxTokens, output_config: { effort }, messages: base };
  if (tools) params.tools = tools;
  let msg = await client.messages.create(params);
  for (let i = 0; msg.stop_reason === 'pause_turn' && i < 4; i++) {
    params.messages = [...base, { role: 'assistant', content: msg.content }];
    msg = await client.messages.create(params);
  }
  if (msg.stop_reason === 'refusal') throw new Error('Claude afviste forespørgslen');
  return msg.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
}

export const clip = (s, n) => String(s ?? '').slice(0, n);
export const today = () => new Date().toLocaleDateString('da-DK', { timeZone: 'Europe/Copenhagen', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
