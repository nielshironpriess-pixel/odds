import { get, put } from '@vercel/blob';

const FILE = 'portefolje.json';

// På Vercel logger biblioteket selv ind på det tilkoblede lager.
export const storeReady = () => Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);
export async function load() {
  const r = await get(FILE, { access: 'private', useCache: false });
  return r?.stream ? new Response(r.stream).json() : null;
}
export const store = text => put(FILE, text, { access: 'private', allowOverwrite: true, contentType: 'application/json' });
