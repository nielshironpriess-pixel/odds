import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { anyProfile, read, write } from './store.js';

const derive = promisify(scrypt);
const sha = v => createHash('sha256').update(v).digest('hex');
const same = (a, b) => timingSafeEqual(Buffer.from(sha(a)), Buffer.from(sha(b)));
const wait = ms => new Promise(r => setTimeout(r, ms));
const COOKIE = 'medvind', YEAR = 365 * 86400;
const cookie = (value, age) => `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`;
const account = id => `profiler/${id}/konto.json`;

export const json = (body, status = 200, headers = {}) => Response.json(body, { status, headers: { 'cache-control': 'no-store', ...headers } });
export const cleanName = v => String(v ?? '').normalize('NFC').trim().toLowerCase();
export const profileId = name => sha(cleanName(name)).slice(0, 40);
const hash = async (password, salt) => (await derive(String(password).normalize('NFC'), salt, 32)).toString('hex');

// Cookien er "<profil>.<nøgle>". Kun nøglens hash bliver gemt.
export async function session(req) {
  const m = new RegExp(`(?:^|; )${COOKIE}=([0-9a-f]{40})\\.([0-9a-f]{64})(?:;|$)`).exec(req.headers.get('cookie') || '');
  if (!m) return null;
  const profile = await read(account(m[1]));
  const key = sha(m[2]);
  return profile?.sessions.some(s => s.key === key) ? { id: m[1], key, profile } : null;
}

function newSession(profile) {
  const token = randomBytes(32).toString('hex');
  profile.sessions = [...profile.sessions, { key: sha(token), at: new Date().toISOString() }].slice(-10);
  return token;
}

// Den første profil kan oprettes frit. Derefter kræver nye profiler APP_KODE, så fremmede ikke kan bruge Claude-nøglen.
export async function create({ name, password, code }) {
  if (cleanName(name).length < 2 || cleanName(name).length > 60) return json({ error: 'bad_name' }, 400);
  if (String(password ?? '').length < 10 || String(password).length > 200) return json({ error: 'short_password' }, 400);
  if (await anyProfile() && !(process.env.APP_KODE && same(String(code ?? ''), process.env.APP_KODE))) {
    await wait(1500);
    return json({ error: 'code_needed' }, 403);
  }
  const id = profileId(name), salt = randomBytes(16).toString('hex');
  const profile = { name: String(name).trim(), salt, hash: await hash(password, salt), sessions: [] };
  const token = newSession(profile);
  if (!await write(account(id), profile, true)) return json({ error: 'name_taken' }, 409);
  return json({ ok: true }, 200, { 'set-cookie': cookie(`${id}.${token}`, YEAR) });
}

export async function login({ name, password }) {
  const id = profileId(name), profile = await read(account(id));
  const found = await hash(String(password ?? '').slice(0, 200), profile?.salt || 'ingen');
  if (!profile || !same(found, profile.hash)) {
    await wait(1500);
    return json({ error: 'wrong_login' }, 401);
  }
  const token = newSession(profile);
  await write(account(id), profile);
  return json({ ok: true }, 200, { 'set-cookie': cookie(`${id}.${token}`, YEAR) });
}

export async function logout(req) {
  const s = await session(req);
  if (s) {
    s.profile.sessions = s.profile.sessions.filter(x => x.key !== s.key);
    await write(account(s.id), s.profile);
  }
  return json({ ok: true }, 200, { 'set-cookie': cookie('', 0) });
}
