#!/bin/sh
# Kopierer appens filer fra Medvind-mappen til public/ og kobler web.js på.
set -e
src=${1:?angiv mappen med appens filer}
cp "$src"/app.css "$src"/app.js "$src"/data.js "$src"/sea.js "$src"/market-daily.json "$src"/market-weekly.json "$src"/brief.json "$src"/analysts.json public/
sed -e 's#<script src="data.js">#<script src="web.js"></script><script src="data.js">#' -e 's#<link rel="stylesheet" href="app.css">#<link rel="stylesheet" href="app.css"><link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-192.png"><link rel="icon" href="icon-192.png"><meta name="apple-mobile-web-app-title" content="Medvind">#' "$src"/index.html > public/index.html
