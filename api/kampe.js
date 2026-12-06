// Kommende kampe: Claude søger nettet efter de vigtigste kampe de næste dage.
// Svaret caches i Vercels CDN i 3 timer, så listen ikke koster noget, hver gang appen åbnes.
import { guard, ask, lastJson, clip, today, SEARCH } from './_lib.js';

export default async function handler(req, res) {
  if (!guard(req, res)) return;
  try {
    const text = await ask(`I dag er det ${today()} (dansk tid). Find med web search de vigtigste fodboldkampe fra nu og de næste 3 døgn, som en dansk fodboldfan vil spille på: Premier League, 3F Superliga, Champions League, Europa League, Conference League, La Liga, Serie A, Bundesliga og landskampe. Tag topkampe, derbyer og alle kampe med danske hold eller mange danske spillere. 8 til 14 kampe. Bekræft dato og tid.
Svar til sidst KUN med ét JSON-objekt:
{"matches":[{"home":"Arsenal","away":"Tottenham","comp":"Premier League","kickoff":"2026-12-07T16:30:00Z","venue":"Emirates Stadium","why":"kort: hvorfor kampen er interessant"}]}
kickoff i UTC. Sorter efter kickoff.`, { tools: SEARCH(6), effort: 'low', maxTokens: 8000 });
    const out = lastJson(text) || {};
    const matches = (Array.isArray(out.matches) ? out.matches : [])
      .filter((m) => m && m.home && m.away)
      .map((m) => ({ home: clip(m.home, 60), away: clip(m.away, 60), comp: clip(m.comp, 60), kickoff: clip(m.kickoff, 30), venue: clip(m.venue, 80), why: clip(m.why, 200) }))
      .slice(0, 16);
    if (!matches.length) return res.status(502).json({ error: 'Kunne ikke finde kampe lige nu' });
    res.setHeader('Cache-Control', 'public, s-maxage=10800, stale-while-revalidate=43200');
    return res.status(200).json({ matches, fetched: new Date().toISOString() });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Kampene kunne ikke hentes lige nu' });
  }
}
