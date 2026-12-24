import Anthropic from '@anthropic-ai/sdk';
import { json, session } from '../lib/auth.js';

const failure = e => e instanceof Anthropic.RateLimitError ? 'rate_limited'
  : e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError ? 'not_granted' : 'failed';

const text = m => m.content.filter(b => b.type === 'text').map(b => b.text).join('');
function sources(m) {
  const found = new Map();
  for (const b of m.content) if (b.type === 'text') for (const c of b.citations || []) if (c.url) found.set(c.url, c.title || c.url);
  if (!found.size) for (const b of m.content) if (b.type === 'web_search_tool_result' && Array.isArray(b.content)) for (const r of b.content) found.set(r.url, r.title);
  return [...found].slice(0, 6).map(([url, title]) => ({ url, title }));
}

export async function POST(req) {
  if (!process.env.ANTHROPIC_API_KEY || !await session(req)) return json({ error: 'not_granted' }, 401);
  const body = await req.json().catch(() => null);
  const messages = body?.messages;
  const valid = Array.isArray(messages) && messages.length > 0 && messages.length <= 12 && messages.at(-1).role === 'user'
    && messages.every(m => ['user', 'assistant'].includes(m.role) && typeof m.content === 'string');
  if (!valid || JSON.stringify(messages).length > 40_000) return json({ error: 'bad_request' }, 400);

  const client = new Anthropic();
  const enc = new TextEncoder();
  const out = new ReadableStream({
    async start(ctrl) {
      const send = o => ctrl.enqueue(enc.encode(JSON.stringify(o) + '\n'));
      try {
        let history = messages, final, answer = '';
        // Lange søgninger kan stoppe undervejs med pause_turn og skal så fortsættes.
        for (let turn = 0; turn < 4; turn++) {
          const stream = client.beta.messages.stream({
            model: 'claude-opus-5-6',
            max_tokens: 16000,
            output_config: { effort: 'medium' },
            betas: ['server-side-fallback-2026-07-01'],
            fallbacks: 'default',
            messages: history,
            ...(body.webSearch ? { tools: [{ type: 'web_search_20260318', name: 'web_search', max_uses: 5, user_location: { type: 'approximate', country: 'DK', timezone: 'Europe/Copenhagen' } }] } : {})
          }, { signal: req.signal });
          stream.on('text', delta => { answer += delta; send({ text: answer }); });
          final = await stream.finalMessage();
          if (final.stop_reason !== 'pause_turn') break;
          history = [...history, { role: 'assistant', content: final.content }];
        }
        if (final.stop_reason === 'refusal') send({ error: 'refused' });
        else send({ done: true, text: answer || text(final), sources: sources(final) });
      } catch (e) {
        console.error('ask', e?.status, e?.message);
        send({ error: failure(e) });
      }
      ctrl.close();
    }
  });
  return new Response(out, { headers: { 'content-type': 'application/x-ndjson', 'cache-control': 'no-store' } });
}
