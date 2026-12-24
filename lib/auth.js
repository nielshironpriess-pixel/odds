import { createHash, timingSafeEqual } from 'node:crypto';

const hash = v => createHash('sha256').update(v).digest();
const code = () => process.env.APP_KODE || '';
const given = req => { try { return decodeURIComponent(req.headers.get('x-kode') || ''); } catch { return ''; } };

export const codeReady = () => code().length > 0;
// Porteføljen gemmes kun på serveren, hvis koden er for lang til at blive gættet.
export const codeStrong = () => code().length >= 12;
export async function allowed(req) {
  if (!codeReady()) return false;
  if (timingSafeEqual(hash(given(req)), hash(code()))) return true;
  if (given(req)) await new Promise(r => setTimeout(r, 1500));
  return false;
}
export const json = (body, status = 200, cache = 'no-store') => Response.json(body, { status, headers: { 'cache-control': cache } });
