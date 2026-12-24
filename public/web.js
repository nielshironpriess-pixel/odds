// Broen mellem Medvind og Vercel: samme grænseflade som appen bruger på claude.ai.
{
  const get = k => { try { return localStorage.getItem('medvind.' + k); } catch { return null; } };
  const put = (k, v) => { try { v ? localStorage.setItem('medvind.' + k, v) : localStorage.removeItem('medvind.' + k); } catch { } };
  // Koden fra Odds, der tidligere lå på samme adresse, gælder stadig.
  const old = () => { try { const v = localStorage.getItem('odds.kode') || ''; return v[0] === '"' ? JSON.parse(v) : v; } catch { return ''; } };
  const head = () => ({ 'x-kode': encodeURIComponent(get('code') || old()) });
  const fail = code => Object.assign(new Error(code), { code });
  const status = fetch('/api/status', { headers: head() }).then(r => r.json()).catch(() => ({}));
  const missing = () => { try { return Object.values(JSON.parse(get('state'))?.custom || {}).map(c => c.isin).sort().join(','); } catch { return ''; } };
  const snap = v => ({ exists: v != null, data: () => v, metadata: { fromCache: false } });

  async function prices(w) {
    const r = await fetch(`/api/market?w=${w}&x=${missing()}`).catch(() => null);
    if (r?.ok) return r.json();
    return (await fetch(`market-${w}.json`)).json();
  }
  const docs = {
    'market/daily': () => prices('daily'), 'market/weekly': () => prices('weekly'),
    state: async () => { const r = await fetch('/api/state', { headers: head() }); if (!r.ok) throw fail('unavailable'); return (await r.json()).state; }
  };
  let refresh; // nye papirer skal have kurser med det samme
  const doc = path => ({
    get: async () => snap(docs[path] ? await docs[path]() : null),
    set: async v => { if (path === 'wanted/list') { refresh?.(); return; } if (path !== 'state') return; const r = await fetch('/api/state', { method: 'PUT', headers: head(), body: JSON.stringify(v) }); if (!r.ok) throw fail('unavailable'); },
    onSnapshot: fn => { if (path === 'brief/latest') fetch('brief.json').then(r => r.json()).then(v => fn(snap(v)), () => { }); else fn(snap(null)); if (path === 'market/weekly') { refresh = () => fn(snap(null)); setInterval(() => document.hidden || fn(snap(null)), 300000); } }
  });
  const db = { doc, collection: () => ({ doc }) };

  const sample = async (input, o = {}) => {
    const messages = typeof input === 'string' ? [{ role: 'user', content: input }] : input;
    const r = await fetch('/api/ask', { method: 'POST', headers: { ...head(), 'content-type': 'application/json' }, body: JSON.stringify({ messages, webSearch: !!o.webSearch }) });
    if (!r.ok) throw fail(r.status === 401 ? 'not_granted' : 'failed');
    const rd = r.body.getReader(), dec = new TextDecoder(); let buf = '';
    for (;;) {
      const { done, value } = await rd.read(); buf += dec.decode(value || new Uint8Array(), { stream: !done });
      const lines = buf.split('\n'); buf = lines.pop();
      for (const l of lines) { const m = JSON.parse(l); if (m.error) throw fail(m.error); if (m.done) return m; o.onText?.({ text: m.text }); }
      if (done) throw fail('failed');
    }
  };
  sample.limits = async () => ({ webSearch: true });
  sample.json = async (input, o) => { const { text } = await sample(input, o); return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); };

  self.MEDVIND_WEB = {
    async mount(el, say) {
      const s = await status; if (!el.isConnected) return;
      const box = document.createElement('div'); box.className = 'fld';
      box.innerHTML = `<h3 class="mt">Adgangskode</h3><p></p>${s.ready ? '<label for="wC" class="s">Kode</label><input class="f" id="wC" type="password" autocomplete="current-password"><button class="btn alt mt" id="wB">Gem koden</button>' : ''}`;
      box.querySelector('p').textContent = !s.ready ? 'Koden er ikke sat op på Vercel endnu, så dine data ligger kun på denne enhed.' : s.ok ? `Koden er godkendt. ${s.claude ? 'Claude er slået til.' : 'Claude mangler en API-nøgle på Vercel.'} ${s.sync ? 'Dine data følger med på alle enheder.' : s.store && !s.strong ? 'Koden skal være mindst 12 tegn, før dine data kan følge med på alle enheder. Skift APP_KODE på Vercel.' : 'Dine data ligger kun på denne enhed.'}` : 'Skriv koden for at slå Claude og synkronisering til på denne enhed.';
      el.append(box);
      if (s.ready) box.querySelector('#wB').onclick = async () => { put('code', box.querySelector('#wC').value.trim()); const n = await fetch('/api/status', { headers: head() }).then(r => r.json()).catch(() => ({})); if (n.ok) location.reload(); else say('Koden passer ikke'); };
    }
  };
  self.claude = {
    use: async n => {
      if (n === 'db') return db;
      const s = await status;
      if (n === 'user') return s.ok && s.sync ? { id: async () => 'me' } : null;
      if (n === 'sample') return s.ok && s.claude ? sample : null;
      return null;
    }
  };
}
