const url = () => process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = () => process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

export const redisReady = () => Boolean(url() && token());
export async function redis(...command) {
  const r = await fetch(url(), { method: 'POST', headers: { authorization: `Bearer ${token()}` }, body: JSON.stringify(command) });
  if (!r.ok) throw new Error(`Redis svarede ${r.status}`);
  return (await r.json()).result;
}
