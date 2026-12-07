// Status for en analyse, der kører i baggrunden: running, done (med data) eller error.
import { getCache } from '@vercel/functions';
import { guard } from './_lib.js';

export default async function handler(req, res) {
  if (!guard(req, res)) return;
  res.setHeader('Cache-Control', 'no-store');
  const id = String(req.query.id || '');
  if (!/^[a-z0-9]{12,40}$/.test(id)) return res.status(400).json({ error: 'Ukendt job' });
  const j = await getCache().get('analyse:' + id).catch(() => null);
  if (!j) return res.status(404).json({ status: 'missing', error: 'Analysen blev ikke fundet. Prøv igen.' });
  if (j.status === 'running' && Date.now() - j.started > 330000) return res.status(200).json({ status: 'error', error: 'Analysen tog for lang tid. Prøv igen.' });
  return res.status(200).json(j);
}
