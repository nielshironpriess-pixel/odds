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
      const c = (await r.json()).chart.result[0], v = c.indicators.quote[0].close, off = c.meta.gmtoffset || 0, n = v.length - 1, last = c.meta.regularMarketPrice;
      // Yahoo mangler nogle gange den nyeste dag i rækken, men har lukkekursen i meta.
      if (n >= 0 && !v[n] && last && (interval !== '1d' || day((c.timestamp[n] + off) * 1000) === day((c.meta.regularMarketTime + off) * 1000))) v[n] = last;
      return { cur: c.meta.currency, name: c.meta.longName || c.meta.shortName || symbol, s: c.timestamp.map((t, i) => [day((t + off) * 1000), v[i]]).filter(x => x[1]) };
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

// Mindre børser, der viser de samme aktier som hovedbørsen, holdes ude af søgningen.
const COPIES = /\.(XD|XC|IL|HA|HM|MU|DU|SG|BE|F|VI|SA|MX|BA|SN|NE|TI)$/;
const KINDS = { EQUITY: 'stock', ETF: 'etf', MUTUALFUND: 'etf' };
export const SYMBOL = /^[A-Z0-9][A-Z0-9.\-]{0,19}$/;

export async function search(q) {
  const l = await find(q), cut = q.replace(/\s+\S+$/, ''); // "Volvo B" giver intet hos Yahoo, "Volvo" gør
  return l.length || cut === q || cut.length < 2 ? l : find(cut);
}

async function find(q) {
  const r = await fetch(`${HOST}/v1/finance/search?quotesCount=20&newsCount=0&q=${encodeURIComponent(q)}`, { ...HEAD, signal: AbortSignal.timeout(6000) });
  if (!r.ok) throw new Error('source_down');
  return (await r.json()).quotes.filter(x => KINDS[x.quoteType] && SYMBOL.test(x.symbol) && !COPIES.test(x.symbol))
    .map(x => ({ sym: x.symbol, name: x.longname || x.shortname || x.symbol, type: KINDS[x.quoteType], ex: x.exchDisp || x.exchange || '' }))
    .sort((a, b) => b.sym.endsWith('.CO') - a.sym.endsWith('.CO')).slice(0, 8);
}

// Kurser i pence og lignende regnes om til hele kroner, pund osv.
const MINOR = { GBp: 'GBP', GBX: 'GBP', ZAc: 'ZAR', ILA: 'ILS' };
function major(g) { return g && MINOR[g.cur] ? { ...g, cur: MINOR[g.cur], s: g.s.map(([d, v]) => [d, v / 100]) } : g; }

export async function market(weekly, isins, symbols = []) {
  const extra = (await pool(isins, 5, async i => ['X' + i, await symbolFor(i)])).filter(x => x[1]).concat(symbols.map(s => ['Y' + s, s]));
  const list = [...Object.entries(UNIVERSE), ...extra];
  const load = async l => { const got = await pool(l, 10, ([, sym]) => weekly ? closes(sym, '5y', '1wk') : closes(sym, '1y', '1d')); return l.map(([id], i) => [id, major(got[i])]).filter(([, g]) => g && g.s.length > 1); };
  let ok = await load(list);
  const known = new Set(['DKK', ...ok.filter(([id]) => id.startsWith('FX_')).map(([id]) => id.slice(3))]), added = new Set(extra.map(x => x[0]));
  const more = [...new Set(ok.filter(([id, g]) => added.has(id) && !known.has(g.cur)).map(([, g]) => g.cur))].filter(c => /^[A-Z]{3}$/.test(c));
  const fx = await load(more.map(c => ['FX_' + c, c + 'DKK=X'])); for (const [id] of fx) known.add(id.slice(3));
  ok = ok.filter(([id, g]) => !added.has(id) || known.has(g.cur)); const count = ok.length; ok.push(...fx);
  const days = [...new Set(ok.flatMap(([, g]) => g.s.map(x => x[0])))].sort();
  let dates;
  if (weekly) { dates = []; const end = days.at(-1); for (let t = Date.parse(days[0]); day(t) < end; t += 7 * 864e5) dates.push(day(t)); dates.push(end); }
  else dates = days.filter(d => ![0, 6].includes(new Date(d).getUTCDay()));
  return {
    count, wanted: list.length,
    data: {
      asof: new Date().toISOString(), src: 'Yahoo Finance', dates,
      day: Object.fromEntries(ok.map(([id, g]) => [id, g.s.at(-1)[0]])),
      sym: Object.fromEntries(extra),
      cur: Object.fromEntries(ok.filter(([id]) => added.has(id)).map(([id, g]) => [id, g.cur])),
      from: Object.fromEntries(ok.filter(([, g]) => Date.parse(g.s[0][0]) - Date.parse(dates[0]) > 14 * 864e5).map(([id, g]) => [id, g.s[0][0]])),
      s: Object.fromEntries(ok.map(([id, g]) => [id, fill(g.s, dates)]))
    }
  };
}

// Korte kurser i kroner til widgetten: tre måneder med fælles datoer.
export async function quotes(symbols) {
  const got = (await pool(symbols, 6, async s => [s, major(await closes(s, '3mo', '1d'))])).filter(([, g]) => g && g.s.length > 1);
  const curs = [...new Set(got.map(([, g]) => g.cur))].filter(c => c !== 'DKK' && /^[A-Z]{3}$/.test(c));
  const fx = Object.fromEntries((await pool(curs, 4, async c => [c, await closes(c + 'DKK=X', '3mo', '1d')])).filter(([, g]) => g?.s.length));
  const ok = got.filter(([, g]) => g.cur === 'DKK' || fx[g.cur]);
  const dates = [...new Set(ok.flatMap(([, g]) => g.s.map(x => x[0])))].sort(), items = {};
  for (const [sym, g] of ok) {
    const rate = g.cur === 'DKK' ? null : fill(fx[g.cur].s, dates), v = fill(g.s, dates).map((x, i) => Number((rate ? x * rate[i] : x).toPrecision(6)));
    const n = dates.indexOf(g.s.at(-1)[0]), p = dates.indexOf(g.s.at(-2)[0]);
    items[sym] = { name: g.name, day: dates[n], price: v.at(-1), prev: v[p] * v.at(-1) / v[n], hist: v };
  }
  return { at: new Date().toISOString(), dates, items };
}

// Aktiens egen side: kursen i dag, overskud, prisniveau, meddelelser og lignende aktier. Hver del må gerne mangle.
export async function detail(symbol) {
  const ask = async (path, pick) => { try { const r = await fetch(HOST + path, { ...HEAD, signal: AbortSignal.timeout(7000) }); return r.ok ? pick(await r.json()) : null; } catch { return null; } };
  const s = encodeURIComponent(symbol), now = Math.floor(Date.now() / 1000);
  const [day, facts, news, like] = await Promise.all([
    ask(`/v8/finance/chart/${s}?range=1d&interval=5m`, j => {
      const c = j.chart.result[0], v = c.indicators.quote[0].close || [], t = c.timestamp || [], cut = MINOR[c.meta.currency] ? 100 : 1;
      const p = t.map((x, i) => [x * 1000, v[i] / cut]).filter(x => x[1]);
      return { t: p.map(x => x[0]), v: p.map(x => x[1]), prev: (c.meta.previousClose ?? c.meta.chartPreviousClose) / cut, now: c.meta.regularMarketPrice / cut, at: c.meta.regularMarketTime * 1000 };
    }),
    ask(`/ws/fundamentals-timeseries/v1/finance/timeseries/${s}?symbol=${s}&type=annualNetIncome,quarterlyPeRatio&period1=${now - 6 * 31536000}&period2=${now}`, j => {
      const row = k => (j.timeseries.result.find(x => x.meta.type[0] === k)?.[k] || []).filter(Boolean).map(x => ({ d: x.asOfDate, v: x.reportedValue.raw, cur: x.currencyCode }));
      return { inc: row('annualNetIncome').slice(-4), pe: row('quarterlyPeRatio').at(-1) || null };
    }),
    ask(`/ws/insights/v2/finance/insights?symbol=${s}`, j => (j.finance.result?.sigDevs || []).slice(0, 4).map(x => ({ t: x.headline, d: x.date }))),
    ask(`/v6/finance/recommendationsbysymbol/${s}`, j => (j.finance.result?.[0]?.recommendedSymbols || []).map(x => x.symbol).filter(x => SYMBOL.test(x)).slice(0, 5))
  ]);
  const names = await pool(like || [], 5, async sym => { const g = await closes(sym, '5d', '1d'); return g && { sym, name: g.name, ex: '' }; });
  return { day, inc: facts?.inc || [], pe: facts?.pe || null, news: news || [], like: names.filter(Boolean) };
}
