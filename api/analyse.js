// Dyb analyse af én kamp: Claude researcher skader, nyheder, opstillinger, form, vejr og danske odds
// og foreslår tre spil for 100 kr. Svaret caches i CDN'et i 1 time pr. kamp og risiko.
import { createHash } from 'node:crypto';
import { getCache, waitUntil } from '@vercel/functions';
import { guard, ask, lastJson, clip, today, SEARCH } from './_lib.js';

const RISK = { safe: 'forsigtig (prioriter høj sandsynlighed)', mid: 'balanceret', wild: 'vild (gerne højere odds og kombinationer)' };

function prompt(q) {
  return `Du er en skarp fodboldanalytiker og odds-modellør, der arbejder for Niels, en dansk fodboldfan. I dag er det ${today()} (dansk tid). Svar på dansk. Det er til underholdning: lov aldrig gevinst.

KAMP: ${q.home} mod ${q.away}${q.comp ? ' (' + q.comp + ')' : ''}${q.date ? ', omkring ' + q.date : ''}.
Risikoprofil: ${RISK[q.risk] || RISK.mid}.${q.note ? '\nNiels skriver: ' + q.note : ''}

1. Find kampen og bekræft dato, tid og stadion. Findes den ikke de næste 14 dage, så svar {"error":"forklaring"}.
2. Research grundigt med web search: form (sidste 5-6 kampe), tabel, indbyrdes opgør, skader og karantæner (seneste nyt og pressemøder), forventet startopstilling, trænerudtalelser, kampprogram og træthed, motivation, vejrudsigt ved stadion på kamptidspunktet, hjemme/ude-statistik og xG.
3. ODDS: Niels spiller KUN hos Come On (comeon.com/dk). Alle bud skal være spil, der findes hos Come On, og "bookmaker" er altid "Come On". Søg efter Come Ons odds på kampen (comeon.com, oddsportal.com, tvsporten.dk, spilxperten.com, bettingsider.dk). Findes Come Ons tal ikke, så brug det danske markedsgennemsnit som skøn, sæt "dk":false og skriv i "why", at oddset skal tjekkes hos Come On. compare: andre siders odds kun som reference.
4. Sæt dine egne ærlige sandsynligheder og find værdi (sandsynlighed × bedste danske odds > 1). Giv tre bud for 100 kr.: "best" (det der giver mest mening samlet), "safe" (lavere risiko) og "risky" (højere odds, f.eks. vinder + scorer, korrekt resultat eller spillerspil). stake = foreslået indsats i kr. af de 100.

Svar til sidst KUN med ét JSON-objekt og ingen anden tekst:
{"home":"","away":"","comp":"","kickoff":"ISO UTC","venue":"",
"summary":"4-6 sætninger: hvad afgør kampen",
"probs":{"home":0.55,"draw":0.24,"away":0.21,"over25":0.58,"btts":0.52},"xg":{"home":1.8,"away":1.0},"likelyScore":"2-1",
"odds":{"h":1.70,"d":4.0,"a":4.75,"o25":1.75,"u25":2.05,"by":1.80,"bn":1.95,"source":"hvor og hvornår odds er tjekket"},
"oddsBook":{"h":"Unibet","d":"Danske Spil","a":"Come On","o25":"bet365","u25":"Come On","by":"LeoVegas","bn":"Unibet"},"oddsDk":true,
"injuries":{"home":["Spiller (skade, forventet retur)"],"away":[]},"news":["korte nyhedspunkter"],"weather":"kort",
"factors":[{"name":"Form","lean":1,"note":"lean -2 (klar fordel ude) til 2 (klar fordel hjemme)"}],
"bets":{"best":{"selection":"Arsenal vinder","market":"1X2","odds":1.70,"bookmaker":"Come On","dk":true,"compare":[{"bookmaker":"Unibet","odds":1.72,"dk":true}],"prob":0.55,"stake":100,"why":"1-2 sætninger i almindeligt sprog: hvorfor netop dette spil","reasons":["konkret grund med tal fra researchen, f.eks. 'Brøndby har spillet under 2,5 mål i 4 af de sidste 5 hjemmekampe'","grund 2","grund 3"],"against":"den største risiko for at spillet taber"},"safe":{},"risky":{}},
"builders":[{"title":"kort navn, f.eks. 'Favorit + mål'","legs":[{"selection":"Arsenal vinder","prob":0.62},{"selection":"Over 1,5 mål","prob":0.80}],"odds":2.05,"dk":true,"prob":0.55,"stake":100,"why":"1-2 sætninger: hvorfor benene hænger sammen","reasons":["konkret grund med tal","grund 2"],"against":"største risiko"}],"builderNote":"kort: hvordan du har valgt, eller hvorfor der ikke er nogen gode bet builders i kampen",
"watch":["ting at tjekke inden kampstart"],"confidence":3,"sources":[{"title":"kilde","url":"https://..."}]}
5. BET BUILDERS (samme kamp, flere ben): foreslå 1-3 bet builders med lav risiko og god pris, sorteret med den sikreste først. Regler: 2-3 ben pr. builder (helst 2). Hvert ben skal have din sandsynlighed på mindst 0,70, og den samlede chance ("prob", hvor du tager højde for at benene hænger sammen) skal helst være mindst 0,45. Vælg ben der trækker i samme retning (f.eks. favorit vinder + over 1,5 mål, under 3,5 mål + favorit ikke taber, dobbeltchance + under 3,5 mål, favorit over 0,5 mål + over 1,5 mål i alt), aldrig ben der modarbejder hinanden. Brug kun markeder, Come On tilbyder i Bet Builder (1X2, dobbeltchance, over/under mål, begge scorer, holdmål, hjørnespark, kort). Undgå spillerspil og korrekt resultat her. "odds" = Come Ons Bet Builder-pris, hvis du finder den (dk:true). Ellers skøn: gang benenes odds, juster for at de hænger sammen, og træk ca. 10 % fra for Bet Builder-marginen; sæt dk:false. Kun forslag hvor prob × odds er tæt på 1 eller højere. Er der ingen fornuftige, så giv en tom liste og forklar i builderNote.
De tre bud er separate alternativer, ikke en kombination. Er et bud flere ting i samme kamp (f.eks. vinder + over 2,5), så skriv i market at det er en Bet Builder og giv den samlede odds. Tal skal være tal. Hvert bud SKAL have 2-4 "reasons" med konkrete fakta og tal (form, mål pr. kamp, skader, indbyrdes, vejr, odds-værdi), skrevet så en almindelig fan forstår dem, plus "against". 7-9 factors. compare: 0-3 andre danske sider som reference. "oddsDk":false hvis nogen odds ikke er danske. Kun https-links i sources.`;
}

// Analysen kører i baggrunden (waitUntil) og gemmes i Vercels Runtime Cache, så den bliver færdig,
// selvom telefonen lukker appen. Appen spørger /api/job?id=... indtil status er "done".
export const jobKey = (q) => 'analyse:' + createHash('sha1').update(JSON.stringify([q.home, q.away, q.comp, q.date, q.risk, q.note].map((x) => String(x).toLowerCase()))).digest('hex').slice(0, 20);

const uerr = (m) => Object.assign(new Error(m), { user: true });

async function run(q, id) {
  const cache = getCache();
  try {
    const text = await ask(prompt(q), { tools: SEARCH(8), effort: 'medium' });
    const a = lastJson(text);
    if (!a) throw uerr('Analysen kunne ikke læses. Prøv igen.');
    if (a.error) throw uerr(clip(a.error, 300));
    if (!Array.isArray(a.builders)) a.builders = [];
    a.builders = a.builders.filter((b) => b && Array.isArray(b.legs) && b.legs.length >= 2).slice(0, 3);
    if (!a.probs || !a.bets) throw uerr('Analysen var ufuldstændig. Prøv igen.');
    a.updated = new Date().toISOString();
    a.home = a.home || q.home; a.away = a.away || q.away;
    await cache.set(id, { status: 'done', data: a }, { ttl: 3600 });
  } catch (e) {
    console.error(e);
    const msg = e.user ? e.message : 'Analysen kunne ikke laves lige nu. Prøv igen om lidt.';
    await cache.set(id, { status: 'error', error: msg }, { ttl: 900 });
  }
}

export default async function handler(req, res) {
  if (!guard(req, res)) return;
  res.setHeader('Cache-Control', 'no-store');
  const q = {
    home: clip(req.query.home, 60).trim(), away: clip(req.query.away, 60).trim(), comp: clip(req.query.comp, 60).trim(),
    date: clip(req.query.date, 20).trim(), risk: ['safe', 'mid', 'wild'].includes(req.query.risk) ? req.query.risk : 'mid', note: clip(req.query.note, 300).trim(),
  };
  if (!q.home || !q.away) return res.status(400).json({ error: 'Skriv begge hold' });
  const id = jobKey(q), cache = getCache();
  const have = await cache.get(id).catch(() => null);
  const fresh = have && (have.status === 'done' || (have.status === 'running' && Date.now() - have.started < 320000));
  if (fresh && !req.query.n) return res.status(200).json({ job: id, ...have });
  if (have?.status === 'running' && Date.now() - have.started < 320000) return res.status(200).json({ job: id, ...have });
  const job = { status: 'running', started: Date.now() };
  await cache.set(id, job, { ttl: 900 });
  waitUntil(run(q, id));
  return res.status(202).json({ job: id, ...job });
}
