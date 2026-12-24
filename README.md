# Medvind

Dansk investeringsapp: markedsoverblik, spejder, råd og ordrelister til Nordnet. Appen handler ikke selv; du lægger ordrerne hos Nordnet og bekræfter dem i appen.

Almindelig HTML/CSS/JavaScript uden build plus Vercel-funktioner.

## Miljøvariabler på Vercel

| Navn | Hvad |
| --- | --- |
| `ANTHROPIC_API_KEY` | Nøglen, som Claude-svarene betales med |
| `APP_KODE` | Appens kode. Uden den er Claude slået fra, så andre ikke kan bruge nøglen |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Valgfri. Kommer med en Upstash Redis-database fra Vercel og deler porteføljen mellem enheder. Kræver, at `APP_KODE` er mindst 12 tegn |

Uden database ligger porteføljen kun i browseren.

## Filer

| Fil | Hvad |
| --- | --- |
| `public/` | Appen. `web.js` forbinder den med funktionerne |
| `api/market.js` | Kurser fra Yahoo Finance, gemt i cache i 5 minutter |
| `api/ask.js` | Claude med websøgning |
| `api/state.js` | Porteføljen, hvis der er en database |
| `sync.sh` | Henter en ny udgave af appens filer ind i `public/` |
