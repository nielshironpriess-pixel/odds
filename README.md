# Medvind

Dansk investeringsapp: markedsoverblik, spejder, råd og ordrelister til Nordnet. Appen handler ikke selv; du lægger ordrerne hos Nordnet og bekræfter dem i appen.

Almindelig HTML/CSS/JavaScript uden build plus Vercel-funktioner.

## Miljøvariabler på Vercel

| Navn | Hvad |
| --- | --- |
| `ANTHROPIC_API_KEY` | Nøglen, som Claude-svarene betales med |
| `APP_KODE` | Skal bruges for at oprette flere profiler efter den første, så fremmede ikke kan bruge nøglen |
| `BLOB_STORE_ID` | Kommer med det private Blob-lager på Vercel, hvor profiler og porteføljer ligger |

Uden profil ligger porteføljen kun i browseren. Adgangskoder gemmes kun som scrypt-hash.

## Filer

| Fil | Hvad |
| --- | --- |
| `public/` | Appen. `web.js` forbinder den med funktionerne |
| `api/market.js` | Kurser fra Yahoo Finance, gemt i cache i 5 minutter |
| `api/ask.js` | Claude med websøgning |
| `api/profile.js` | Opret profil, log ind og log ud |
| `api/state.js` | Profilens portefølje |
| `sync.sh` | Henter en ny udgave af appens filer ind i `public/` |
