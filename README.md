# Medvind

Dansk investeringsapp: markedsoverblik, spejder, råd og ordrelister til Nordnet. Appen handler ikke selv; du lægger ordrerne hos Nordnet og bekræfter dem i appen.

Almindelig HTML/CSS/JavaScript uden build plus Vercel-funktioner.

## Miljøvariabler på Vercel

| Navn | Hvad |
| --- | --- |
| `ANTHROPIC_API_KEY` | Nøglen, som Claude-svarene betales med |
| `APP_KODE` | Appens kode. Uden den er Claude slået fra, så andre ikke kan bruge nøglen |
| `BLOB_STORE_ID` | Kommer med det private Blob-lager på Vercel, som deler porteføljen mellem enheder. Kræver, at `APP_KODE` er mindst 12 tegn |

Uden lager ligger porteføljen kun i browseren.

## Filer

| Fil | Hvad |
| --- | --- |
| `public/` | Appen. `web.js` forbinder den med funktionerne |
| `api/market.js` | Kurser fra Yahoo Finance, gemt i cache i 5 minutter |
| `api/ask.js` | Claude med websøgning |
| `api/state.js` | Porteføljen, hvis der er et lager |
| `sync.sh` | Henter en ny udgave af appens filer ind i `public/` |
