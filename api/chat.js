// Opfølgende spørgsmål om en kamp. Claude må lave et par hurtige søgninger, hvis spørgsmålet kræver nyt.
import { guard, ask, clip, today, SEARCH } from './_lib.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Brug POST' });
  if (!guard(req, res)) return;
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const match = clip(JSON.stringify(body.match || {}), 20000);
  const turns = (Array.isArray(body.turns) ? body.turns : []).slice(-8)
    .filter((t) => t && (t.role === 'user' || t.role === 'assistant') && t.content)
    .map((t) => ({ role: t.role, content: clip(t.content, 2000) }));
  if (!turns.length || turns[turns.length - 1].role !== 'user') return res.status(400).json({ error: 'Skriv et spørgsmål' });
  const rules = `Du er Niels' fodboldanalytiker. I dag er det ${today()}. Svar kort og konkret på dansk (højst 140 ord). Han vil spille for ${Number(body.budget) || 100} kr. og spiller KUN hos Come On, så foreslå kun spil og odds hos Come On. Her er din research af kampen som JSON: ${match}
Byg på researchen. Søg kun på nettet, hvis spørgsmålet kræver nyere info. Vær ærlig om usikkerhed, og lov aldrig gevinst.`;
  try {
    const text = await ask(null, { messages: [{ role: 'user', content: rules }, { role: 'assistant', content: 'Forstået. Hvad vil du vide?' }, ...turns], tools: SEARCH(2), effort: 'low', maxTokens: 4000 });
    return res.status(200).json({ text: text.trim() });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Kunne ikke svare lige nu' });
  }
}
