import { UNIVERSE } from './universe.js';

const HOST = 'https://query1.finance.yahoo.com';
const HEAD = { headers: { 'user-agent': 'Mozilla/5.0' } };
const wait = ms => new Promise(r => setTimeout(r, ms));
const day = ms => new Date(ms).toISOString().slice(0, 10);

async function pool(list, size, fn) {
  const out = Array(list.length); let next = 0;
  await Promise.all(Array.from({ length: size }, async () => { while (next < list.length) { const i = next++; out[i] = await fn(list[i]); } }));
  return out;
}

async function closes(symbol, range, interval) {
  for (let k = 0; k < 2; k++) {
    try {
      const r = await fetch(`${HOST}/v8/finance/chart/${encodeURIComponent(symbol)}?range=${range}&interval=${interval}`, { ...HEAD, signal: AbortSignal.timeout(8000) });
      const c = (await r.json()).chart.result[0], v = c.indicators.quote[0].close, off = c.meta.gmtoffset || 0;
      return { cur: c.meta.currency, s: c.timestamp.map((t, i) => [day((t + off) * 1000), v[i]]).filter(x => x[1]) };
    } catch { await wait(400 * (k + 1)); }
  }
  return null;
}

async function symbolFor(isin) {
  try { return (await (await fetch(`${HOST}/v1/finance/search?quotesCount=1&newsCount=0&q=${isin}`, { ...HEAD, signal: AbortSignal.timeout(6000) })).json()).quotes[0].symbol; } catch { return null; }
}

// Alle papirer får de samme datoer. Mangler en dag, gælder den seneste kurs før den.
function fill(series, dates) {
  let n = 0, v = series[0][1];
  return dates.map(d => { while (n < series.length && series[n][0] <= d) v = series[n++][1]; return Number(v.toPrecision(6)); });
}

export async function market(weekly, isins) {
  const extra = (await pool(isins, 5, async i => ['X' + i, await symbolFor(i)])).filter(x => x[1]);
  const list = [...Object.entries(UNIVERSE), ...extra];
  const got = await pool(list, 10, ([, sym]) => weekly ? closes(sym, '5y', '1wk') : closes(sym, '1y', '1d'));
  const ok = list.map(([id], i) => [id, got[i]]).filter(([, g]) => g && g.s.length > 20);
  const days = [...new Set(ok.flatMap(([, g]) => g.s.map(x => x[0])))].sort();
  let dates;
  if (weekly) { dates = []; const end = days.at(-1); for (let t = Date.parse(days[0]); day(t) < end; t += 7 * 864e5) dates.push(day(t)); dates.push(end); }
  else dates = days.filter(d => ![0, 6].includes(new Date(d).getUTCDay()));
  return {
    count: ok.length, wanted: list.length,
    data: {
      asof: new Date().toISOString(), src: 'Yahoo Finance', dates,
      day: Object.fromEntries(ok.map(([id, g]) => [id, g.s.at(-1)[0]])),
      cur: Object.fromEntries(ok.filter(([id]) => id[0] === 'X').map(([id, g]) => [id, g.cur])),
      s: Object.fromEntries(ok.map(([id, g]) => [id, fill(g.s, dates)]))
    }
  };
}
