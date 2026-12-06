# Odds ⚽

Niels' fodbold-app: Claude finder selv de vigtigste kampe de næste tre døgn, går i dybden med skader, nyheder,
opstillinger, form, indbyrdes opgør, vejr og **danske odds**, og foreslår tre spil for 100 kr.
(det der giver mest mening, et sikrere og et lidt vildere). Kun til underholdning.

Adresse: https://odds-three-blond.vercel.app

Bygget som Kork og Duddi: almindelig HTML/CSS/JavaScript (ingen build) og Vercel-funktioner, der kalder Claude med web search.

## Sæt op på Vercel (ca. 5 min.)
1. [vercel.com/new](https://vercel.com/new) → vælg repoet `odds`, *Framework Preset* = **Other** → **Deploy**.
2. **Settings → Environment Variables**:
   - `ANTHROPIC_API_KEY` (samme slags nøgle som i Kork)
   - `APP_KODE` (valgfri, men anbefalet): en kode, så kun du kan bruge appen og din API-nøgle.
3. **Redeploy**. Åbn adressen i Safari → Del → Føj til hjemmeskærm.

## Pris
En kampanalyse bruger ca. 10 websøgninger og koster typisk 1-3 kr. i API. Svar caches i 1 time pr. kamp,
og kampoversigten i 3 timer, så gentagne visninger er gratis.

## Filer
| Fil | Hvad |
| --- | --- |
| `index.html` | Hele appen: kampkort, tre bud, analyse, chat og dine spil (gemt på telefonen) |
| `api/kampe.js` | Finder kommende kampe (Claude + web search) |
| `api/analyse.js` | Dyb research af én kamp og danske odds |
| `api/chat.js` | Opfølgende spørgsmål om en kamp |
| `api/_lib.js` | Fælles: Claude-kald, JSON og adgangskode |

Spil ansvarligt: [StopSpillet](https://www.stopspillet.dk) 70 22 28 25 · [ROFUS](https://www.spillemyndigheden.dk/rofus)
