// Broen mellem Medvind og Vercel: samme grænseflade som appen bruger på claude.ai.
{
  const get = k => { try { return localStorage.getItem('medvind.' + k); } catch { return null; } };
  const fail = code => Object.assign(new Error(code), { code });
  const status = fetch('/api/profile').then(r => r.json()).catch(() => ({}));
  const missing = k => { try { return Object.values(JSON.parse(get('state'))?.custom || {}).map(c => c[k]).filter(Boolean).sort().map(encodeURIComponent).join(','); } catch { return ''; } };
  const snap = v => ({ exists: v != null, data: () => v, metadata: { fromCache: false } });

  async function prices(w) {
    const r = await fetch(`/api/market?w=${w}&x=${missing('isin')}&y=${missing('sym')}`).catch(() => null);
    if (r?.ok) return r.json();
    return (await fetch(`market-${w}.json`)).json();
  }
  const docs = {
    'market/daily': () => prices('daily'), 'market/weekly': () => prices('weekly'),
    state: async () => { const r = await fetch('/api/state'); if (!r.ok) throw fail('unavailable'); return (await r.json()).state; }
  };
  let refresh; // nye papirer skal have kurser med det samme
  const doc = path => ({
    get: async () => snap(docs[path] ? await docs[path]() : null),
    set: async v => { if (path === 'wanted/list') { refresh?.(); return; } if (path !== 'state') return; const r = await fetch('/api/state', { method: 'PUT', body: JSON.stringify(v) }); if (!r.ok) throw fail('unavailable'); },
    onSnapshot: fn => { if (path === 'brief/latest') fetch('brief.json').then(r => r.json()).then(v => fn(snap(v)), () => { }); else fn(snap(null)); if (path === 'market/weekly') { refresh = () => fn(snap(null)); setInterval(() => document.hidden || fn(snap(null)), 300000); } }
  });
  const db = { doc, collection: () => ({ doc }) };

  const sample = async (input, o = {}) => {
    const messages = typeof input === 'string' ? [{ role: 'user', content: input }] : input;
    const r = await fetch('/api/ask', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages, webSearch: !!o.webSearch }) });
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

  const act = async body => { const r = await fetch('/api/profile', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null); return r ? { ok: r.ok, ...await r.json().catch(() => ({})) } : { ok: false }; };
  const SAY = { bad_name: 'Skriv et navn på mindst 2 tegn', short_password: 'Adgangskoden skal være på mindst 10 tegn', code_needed: 'Appens kode passer ikke', name_taken: 'Navnet er taget. Log ind i stedet, eller vælg et andet', wrong_login: 'Navn eller adgangskode passer ikke' };
  const forget = () => { for (const k of ['state', 'code', 'gaest']) try { localStorage.removeItem('medvind.' + k); } catch { } };

  // Formularen er en rigtig loginformular, så telefonens adgangskoder kan udfylde og gemme den.
  async function form(el, isNew, say, guest) {
    const code = isNew && (await act({ action: 'needs_code' })).code; if (!el.isConnected) return;
    el.innerHTML = `<form method="post"><div class="fld"><div><label for="pN">Navn eller e-mail</label></div><input class="f" id="pN" name="username" autocomplete="username" autocapitalize="none" required></div><div class="fld"><div><label for="pP">Adgangskode</label></div><input class="f" id="pP" name="password" type="password" autocomplete="${isNew ? 'new-password' : 'current-password'}" ${isNew ? 'minlength="10"' : ''} required></div>${isNew ? '<p class="mute s">Mindst 10 tegn. Gem den i telefonens adgangskoder, for den kan ikke sendes til dig, hvis du glemmer den.</p>' : ''}${code ? '<div class="fld"><div><label for="pK">Appens kode</label></div><input class="f" id="pK" autocomplete="off" required></div><p class="mute s">Det er APP_KODE fra Vercel. Den skal kun bruges, når der oprettes en ny profil.</p>' : ''}<p id="pE" role="alert"></p><button class="btn full mt" type="submit">${isNew ? 'Opret profil' : 'Log ind'}</button></form><div class="row mt"><button class="btn alt" id="pS">${isNew ? 'Jeg har en profil' : 'Opret ny profil'}</button>${guest ? '<button class="btn alt" id="pG">Fortsæt uden profil</button>' : ''}</div>`;
    const $ = id => el.querySelector('#' + id);
    $('pS').onclick = () => form(el, !isNew, say, guest);
    if (guest) $('pG').onclick = () => { try { localStorage.setItem('medvind.gaest', '1'); } catch { } document.getElementById('shX').click(); guest(); };
    el.querySelector('form').onsubmit = async e => {
      e.preventDefault(); const b = el.querySelector('[type=submit]'); b.disabled = true; $('pE').textContent = '';
      const r = await act({ action: isNew ? 'create' : 'login', name: $('pN').value, password: $('pP').value, code: $('pK')?.value });
      if (r.ok) { location.reload(); return; }
      b.disabled = false; $('pE').textContent = SAY[r.error] || 'Det lykkedes ikke. Prøv igen om lidt.';
    };
  }

  self.MEDVIND_WEB = {
    // Søger på alle børser. Giver null, hvis kilden ikke svarer.
    search: q => fetch('/api/search?q=' + encodeURIComponent(q)).then(r => r.ok ? r.json() : null).catch(() => null),
    detail: sym => fetch('/api/detail?s=' + encodeURIComponent(sym)).then(r => r.ok ? r.json() : null).catch(() => null),
    // Vises ved start, indtil man logger ind eller vælger at fortsætte uden profil.
    async welcome(sheet, say, next) {
      const s = await status; if (!s.store || s.name || get('gaest')) { next(); return; }
      sheet('Din profil', '<p>Log ind, så er din portefølje den samme på telefon og computer.</p><div id="pF"></div>', el => form(el.querySelector('#pF'), false, say, next));
    },
    async mount(el, say) {
      const s = await status; if (!el.isConnected || !s.store) return;
      el.innerHTML = '<h3 class="mt">Profil</h3><p></p><div></div>'; const [p, box] = [el.children[1], el.children[2]];
      if (!s.name) { p.textContent = 'Log ind for at gemme din portefølje og slå Claude til.'; form(box, false, say); return; }
      p.textContent = `Du er logget ind som ${s.name}. Din portefølje følger med på alle enheder.`;
      box.innerHTML = '<button class="btn alt mt">Log ud</button>';
      box.firstChild.onclick = async () => { if ((await act({ action: 'logout' })).ok) { forget(); location.reload(); } else say('Kunne ikke logge ud. Prøv igen.'); };
    }
  };
  self.claude = {
    use: async n => {
      if (n === 'db') return db;
      const s = await status;
      if (n === 'user') return s.name ? { id: async () => 'me' } : null;
      if (n === 'sample') return s.claude ? sample : null;
      return null;
    }
  };
}
