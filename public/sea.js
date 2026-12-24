// Havet: porteføljens kurve er bølgen, båden sejler på den. Træk hen over vandet for at gå tilbage i tiden.
const Sea = (() => {
  let cv, cx, W = 0, H = 0, pts = [0, 0], shown = [0, 0], from = null, t0 = 0, pos = 1, target = 1, wind = 3, raf = 0, on = true, last = 0, cb = null, boost = 0, clock = 0, spray = [];
  const still = matchMedia('(prefers-reduced-motion:reduce)');
  const night = () => getComputedStyle(document.documentElement).colorScheme === 'dark' || (getComputedStyle(document.documentElement).colorScheme !== 'light' && matchMedia('(prefers-color-scheme:dark)').matches);
  let pad = 40;
  function norm(a) { const n = 90, lo = Math.min(...a), hi = Math.max(...a), k = hi - lo || 1; return Array.from({ length: n }, (_, i) => { const x = i / (n - 1) * (a.length - 1), j = Math.floor(x), f = x - j; return ((a[j] + ((a[j + 1] ?? a[j]) - a[j]) * f) - lo) / k; }); }
  function set(a) { from = shown.length === 90 ? shown.slice() : Array(90).fill(.4); pts = norm(a.length > 1 ? a : [0, 0]); t0 = performance.now(); if (still.matches) { shown = pts.slice(); draw(0); } go(); }
  const at = f => { const x = Math.max(0, Math.min(1, f)) * 89, j = Math.floor(x), k = x - j; return (shown[j] ?? .4) * (1 - k) + (shown[Math.min(89, j + 1)] ?? .4) * k; };
  const X = f => pad + f * (W - pad * 2);
  const amp = () => 1.6 + wind * .8;
  function Y(x) { const f = (x - pad) / (W - pad * 2); return H * .80 - at(f) * H * .27 + Math.sin(x * .028 + clock * 1.5) * amp() + Math.sin(x * .011 - clock) * amp() * .7; }
  function layer(base, a, k, v, col) { cx.beginPath(); cx.moveTo(0, H); for (let x = 0; x <= W + 8; x += 8) cx.lineTo(x, base + Math.sin(x * k + clock * v) * a + Math.sin(x * k * .43 - clock * v * .6) * a); cx.lineTo(W, H); cx.fillStyle = col; cx.fill(); }
  function boat(x, y, r, dark) {
    const s = Math.min(1.25, Math.max(.86, W / 560)); cx.save(); cx.translate(x, y + 5); cx.rotate(r); cx.scale(s, s);
    const b = 5 + wind * 1.7 + boost * 5;
    // storsejl
    cx.beginPath(); cx.moveTo(3, -78); cx.quadraticCurveTo(-13 - b, -44, -34, -15); cx.lineTo(3, -13); cx.closePath(); cx.fillStyle = dark ? '#f2f7f8' : '#ffffff'; cx.fill();
    cx.beginPath(); cx.moveTo(3, -78); cx.quadraticCurveTo(-5 - b * .3, -44, -10, -13.6); cx.lineTo(3, -13); cx.closePath(); cx.fillStyle = dark ? '#c5d9e0' : '#dbeaf0'; cx.fill();
    // fok
    cx.beginPath(); cx.moveTo(6, -70); cx.quadraticCurveTo(19 + b * .6, -40, 32, -13); cx.quadraticCurveTo(17, -17, 6, -13); cx.closePath(); cx.fillStyle = '#ff5a36'; cx.fill();
    cx.beginPath(); cx.moveTo(6, -70); cx.quadraticCurveTo(11, -40, 14, -15); cx.lineTo(6, -13); cx.closePath(); cx.fillStyle = '#d63f1e'; cx.fill();
    cx.fillStyle = '#7a4a2a'; cx.fillRect(3, -82, 2.6, 76);
    cx.beginPath(); cx.moveTo(4, -82); cx.quadraticCurveTo(-6, -87, -15 - boost * 5, -81 + Math.sin(clock * 6) * 2); cx.quadraticCurveTo(-6, -79, 4, -77); cx.fillStyle = '#ffd23f'; cx.fill();
    // skrog
    cx.beginPath(); cx.moveTo(-36, -9); cx.lineTo(40, -11); cx.quadraticCurveTo(31, 8, 15, 10); cx.lineTo(-22, 10); cx.quadraticCurveTo(-33, 7, -36, -9); cx.fillStyle = '#0c3b52'; cx.fill();
    cx.beginPath(); cx.moveTo(-36, -9); cx.lineTo(40, -11); cx.lineTo(37.5, -6); cx.lineTo(-35, -4.4); cx.closePath(); cx.fillStyle = '#ffd23f'; cx.fill();
    cx.restore();
  }
  function draw(ts) {
    if (!cx || !W) return;
    const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts; if (!still.matches) clock += dt * (.7 + wind * .16 + boost * 2); boost *= .965;
    const p = Math.min(1, (performance.now() - t0) / 900), e = 1 - Math.pow(1 - p, 4); if (from) shown = pts.map((v, i) => from[i] + (v - from[i]) * e);
    pos += (target - pos) * (still.matches ? 1 : .2);
    const dark = night(); cx.clearRect(0, 0, W, H);
    // sol eller måne
    const sx = W * .8, sy = H * .30, g = cx.createRadialGradient(sx, sy, 6, sx, sy, H * .3);
    g.addColorStop(0, dark ? 'rgba(210,232,240,.36)' : 'rgba(255,244,196,.95)'); g.addColorStop(1, 'rgba(255,240,190,0)'); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    cx.beginPath(); cx.arc(sx, sy, 21, 0, 7); cx.fillStyle = dark ? '#e6f1f3' : '#ffd23f'; cx.fill();
    if (dark) { cx.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 26; i++) { const a = (i * .6180339 + .07) % 1, b = (i * .7548776 + .03) % 1 * .46; cx.globalAlpha = .3 + .5 * Math.abs(Math.sin(clock * .5 + i)); cx.fillRect(a * W, b * H, 1.6, 1.6); } cx.globalAlpha = 1; }
    else { cx.fillStyle = 'rgba(255,255,255,.72)'; for (const [a, b, s] of [[.12, .42, 1], [.55, .16, .7]]) { const x = ((a * W + clock * 3 * s) % (W + 140)) - 60, y = b * H; cx.beginPath(); cx.ellipse(x, y, 40 * s, 9 * s, 0, 0, 7); cx.ellipse(x + 15 * s, y - 8 * s, 20 * s, 12 * s, 0, 0, 7); cx.ellipse(x - 13 * s, y - 5 * s, 15 * s, 9 * s, 0, 0, 7); cx.fill(); } }
    // ø med fyrtårn
    const hz = H * .60, ix = W * .13; cx.fillStyle = dark ? '#123f53' : '#6fb3ad'; cx.beginPath(); cx.moveTo(ix - 90, hz + 8); cx.quadraticCurveTo(ix - 30, hz - 24, ix + 14, hz - 15); cx.quadraticCurveTo(ix + 62, hz - 12, ix + 92, hz + 8); cx.fill();
    cx.fillStyle = dark ? '#a9c3cc' : '#fff'; cx.beginPath(); cx.moveTo(ix - 4, hz - 15); cx.lineTo(ix - 2, hz - 46); cx.lineTo(ix + 6, hz - 46); cx.lineTo(ix + 8, hz - 15); cx.fill(); cx.fillStyle = '#ff5a36'; cx.fillRect(ix - 2.8, hz - 36, 9.6, 7); cx.fillRect(ix - 3, hz - 51, 10, 5);
    if (dark) { cx.fillStyle = 'rgba(255,226,140,.13)'; cx.beginPath(); const q = Math.sin(clock * .35) * 26; cx.moveTo(ix + 2, hz - 49); cx.lineTo(ix + W * .5, hz - 88 + q); cx.lineTo(ix + W * .5, hz - 28 + q); cx.fill(); }
    layer(hz + 4, 2, .02, .6, dark ? '#0e3c51' : '#5fb6cf'); layer(hz + H * .07, 3 + wind * .3, .016, -.8, dark ? '#0c3447' : '#3a9dbd');
    // porteføljens bølge
    const L = new Path2D(); L.moveTo(0, Y(0)); for (let x = 4; x <= W + 4; x += 4) L.lineTo(x, Y(x)); const F = new Path2D(L); F.lineTo(W + 4, H); F.lineTo(0, H); F.closePath();
    const bx = X(pos), by = Y(bx), sl = Math.atan2(Y(bx + 14) - Y(bx - 14), 28);
    boat(bx, by, Math.max(-.32, Math.min(.32, sl * .8)), dark);
    const w = cx.createLinearGradient(0, H * .5, 0, H); w.addColorStop(0, dark ? '#0f5c78' : '#1585ad'); w.addColorStop(1, dark ? '#072636' : '#0a5a7c'); cx.fillStyle = w; cx.fill(F);
    cx.lineWidth = 2.5; cx.strokeStyle = dark ? '#a5e0ef' : '#f2fcff'; cx.stroke(L);
    if (target < .999) { cx.setLineDash([3, 5]); cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(bx, by + 14); cx.lineTo(bx, H); cx.stroke(); cx.setLineDash([]); }
    if (boost > .12) for (let i = 0; i < 2; i++) spray.push({ x: bx - 30, y: by, vx: -40 - Math.random() * 90, vy: -60 - Math.random() * 90, l: 1 });
    cx.fillStyle = '#fff'; spray = spray.filter(s => (s.l -= dt * 1.5) > 0); for (const s of spray) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 240 * dt; cx.globalAlpha = s.l; cx.beginPath(); cx.arc(s.x, s.y, 2.3, 0, 7); cx.fill(); } cx.globalAlpha = 1;
  }
  let prev = 0; function loop(ts) { raf = 0; if (!on || document.hidden) return; if (ts - prev > 30) { prev = ts; draw(ts); } if (!still.matches || Math.abs(target - pos) > .001) raf = requestAnimationFrame(loop); }
  function go() { if (!raf && on) raf = requestAnimationFrame(loop); }
  function size() { const r = cv.getBoundingClientRect(); if (!r.width) return; const d = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; pad = W > 700 ? Math.max(70, (W - 1088) / 2 + 40) : 42; cv.width = W * d; cv.height = H * d; cx = cv.getContext('2d'); cx.setTransform(d, 0, 0, d, 0, 0); draw(last); go(); }
  function init(el, onScrub) {
    cv = el; cb = onScrub; new ResizeObserver(size).observe(cv); size(); document.addEventListener('visibilitychange', go);
    new IntersectionObserver(e => { on = e[0].isIntersecting; go(); }).observe(cv);
    const mv = e => { const r = cv.getBoundingClientRect(); target = Math.max(0, Math.min(1, (e.clientX - r.left - pad) / (W - pad * 2))); cb(target); go(); }, up = () => { target = 1; cb(null); go(); };
    let dn = false; cv.addEventListener('pointerdown', e => { dn = true; cv.setPointerCapture(e.pointerId); mv(e); }); cv.addEventListener('pointermove', e => { if (dn || e.pointerType === 'mouse') mv(e); });
    for (const t of ['pointerup', 'pointercancel', 'pointerleave']) cv.addEventListener(t, () => { dn = false; up(); });
    cv.addEventListener('keydown', e => { const k = { ArrowLeft: -.04, ArrowRight: .04 }[e.key]; if (!k) return; e.preventDefault(); target = Math.max(0, Math.min(1, target + k)); cb(target >= 1 ? null : target); go(); }); cv.addEventListener('blur', up);
  }
  return { init, set, wind: n => { wind = n; go(); }, sail: () => { boost = 1; go(); } };
})();
