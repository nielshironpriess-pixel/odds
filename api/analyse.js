// Dyb analyse af én kamp: Claude researcher skader, nyheder, opstillinger, form, vejr og danske odds
// og foreslår tre spil for 100 kr. Svaret caches i CDN'et i 1 time pr. kamp og risiko.
import { guard, ask, lastJson, clip, today, SEARCH } from './_lib.js';

const RISK = { safe: 'forsigtig (prioriter høj sandsynlighed)', mid: 'balanceret', wild: 'vild (gerne højere odds og kombinationer)' };

function prompt(q) {
  return `Du er en skarp fodboldanalytiker og odds-modellør, der arbejder for Niels, en dansk fodboldfan. I dag er det ${today()} (dansk tid). Svar på dansk. Det er til underholdning: lov aldrig gevinst.

KAMP: ${q.home} mod ${q.away}${q.comp ? ' (' + q.comp + ')' : ''}${q.date ? ', omkring ' + q.date : ''}.
Risikoprofil: ${RISK[q.risk] || RISK.mid}.${q.note ? '\nNiels skriver: ' + q.note : ''}

1. Find kampen og bekræft dato, tid og stadion. Findes den ikke de næste 14 dage, så svar {"error":"forklaring"}.
2. Research grundigt med web search: form (sidste 5-6 kampe), tabel, indbyrdes opgør, skader og karantæner (seneste nyt og pressemøder), forventet startopstilling, trænerudtalelser, kampprogram og træthed, motivation, vejrudsigt ved stadion på kamptidspunktet, hjemme/ude-statistik og xG.
3. ODDS: Niels spiller kun hos danske licenserede spiludbydere (Danske Spil/Oddset, Come On, bet365, Unibet, LeoVegas, Betano, Mr Green, NordicBet, Bet25, Spilnu, Stake, Betinia m.fl.). Find de bedste DANSKE odds (oddsportal.com, tvsporten.dk, spilxperten.com og bettingsider.dk viser ofte danske sider) og skriv hvilken side hvert tal er fra. UK- eller andre udenlandske odds må kun bruges, hvis intet dansk tal findes, og så markeret "dk":false. Danske odds er ofte lavere end UK-odds, så skriv aldrig et UK-tal som om det var dansk.
4. Sæt dine egne ærlige sandsynligheder og find værdi (sandsynlighed × bedste danske odds > 1). Giv tre bud for 100 kr.: "best" (det der giver mest mening samlet), "safe" (lavere risiko) og "risky" (højere odds, f.eks. vinder + scorer, korrekt resultat eller spillerspil). stake = foreslået indsats i kr. af de 100.

Svar til sidst KUN med ét JSON-objekt og ingen anden tekst:
{"home":"","away":"","comp":"","kickoff":"ISO UTC","venue":"",
"summary":"4-6 sætninger: hvad afgør kampen",
"probs":{"home":0.55,"draw":0.24,"away":0.21,"over25":0.58,"btts":0.52},"xg":{"home":1.8,"away":1.0},"likelyScore":"2-1",
"odds":{"h":1.70,"d":4.0,"a":4.75,"o25":1.75,"u25":2.05,"by":1.80,"bn":1.95,"source":"hvor og hvornår odds er tjekket"},
"oddsBook":{"h":"Unibet","d":"Danske Spil","a":"Come On","o25":"bet365","u25":"Come On","by":"LeoVegas","bn":"Unibet"},"oddsDk":true,
"injuries":{"home":["Spiller (skade, forventet retur)"],"away":[]},"news":["korte nyhedspunkter"],"weather":"kort",
"factors":[{"name":"Form","lean":1,"note":"lean -2 (klar fordel ude) til 2 (klar fordel hjemme)"}],
"bets":{"best":{"selection":"Arsenal vinder","market":"1X2","odds":1.70,"bookmaker":"Unibet","dk":true,"compare":[{"bookmaker":"Unibet","odds":1.70,"dk":true}],"prob":0.55,"stake":100,"why":"1-2 sætninger i almindeligt sprog: hvorfor netop dette spil","reasons":["konkret grund med tal fra researchen, f.eks. 'Brøndby har spillet under 2,5 mål i 4 af de sidste 5 hjemmekampe'","grund 2","grund 3"],"against":"den største risiko for at spillet taber"},"safe":{},"risky":{}},
"watch":["ting at tjekke inden kampstart"],"confidence":3,"sources":[{"title":"kilde","url":"https://..."}]}
De tre bud er separate alternativer, ikke en kombination. Er et bud flere ting i samme kamp (f.eks. vinder + over 2,5), så skriv i market at det er en Bet Builder og giv den samlede odds. Tal skal være tal. Hvert bud SKAL have 2-4 "reasons" med konkrete fakta og tal (form, mål pr. kamp, skader, indbyrdes, vejr, odds-værdi), skrevet så en almindelig fan forstår dem, plus "against". 7-9 factors. compare: 2-5 sider, højeste danske først. "oddsDk":false hvis nogen odds ikke er danske. Kun https-links i sources.`;
}

export default async function handler(req, res) {
  if (!guard(req, res)) return;
  const q = {
    home: clip(req.query.home, 60).trim(), away: clip(req.query.away, 60).trim(), comp: clip(req.query.comp, 60).trim(),
    date: clip(req.query.date, 20).trim(), risk: ['safe', 'mid', 'wild'].includes(req.query.risk) ? req.query.risk : 'mid', note: clip(req.query.note, 300).trim(),
  };
  if (!q.home || !q.away) return res.status(400).json({ error: 'Skriv begge hold' });
  try {
    const text = await ask(prompt(q), { tools: SEARCH(10), effort: 'medium' });
    const a = lastJson(text);
    if (!a) return res.status(502).json({ error: 'Analysen kunne ikke læses. Prøv igen.' });
    if (a.error) return res.status(404).json({ error: clip(a.error, 300) });
    if (!a.probs || !a.bets) return res.status(502).json({ error: 'Analysen var ufuldstændig. Prøv igen.' });
    a.updated = new Date().toISOString();
    a.home = a.home || q.home; a.away = a.away || q.away;
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=600');
    return res.status(200).json(a);
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Analysen kunne ikke laves lige nu. Prøv igen om lidt.' });
  }
}
