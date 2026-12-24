import { BlobError, get, head, list, put } from '@vercel/blob';

// På Vercel logger biblioteket selv ind på det tilkoblede, private lager.
export const storeReady = () => Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);

export async function read(file) {
  const r = await get(file, { access: 'private', useCache: false });
  return r?.stream ? new Response(r.stream).json() : null;
}

/** Returnerer false, hvis filen findes i forvejen og kun må oprettes. */
export async function write(file, data, onlyNew = false) {
  try {
    await put(file, JSON.stringify(data), { access: 'private', allowOverwrite: !onlyNew, contentType: 'application/json' });
    return true;
  } catch (e) {
    if (onlyNew && e instanceof BlobError && await head(file).catch(() => null)) return false;
    throw e;
  }
}

export const anyProfile = async () => (await list({ prefix: 'profiler/', limit: 1 })).blobs.length > 0;
