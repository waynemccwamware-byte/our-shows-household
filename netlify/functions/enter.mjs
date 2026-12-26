import { answer, found, house, remember, right, store } from '../house.mjs';
import { FIRST } from '../first.mjs';

/** The passcode, given once on each device. The very first one given is the one the house keeps, and starts the list. */
const TRIES = 20;   // wrong ones an hour, from everywhere together

export default async (req, context) => {
  if (!(req.headers.get('content-type') || '').startsWith('application/json')) return answer({ why: 'type' }, 415);
  const code = String((await req.json().catch(() => ({}))).code || '').trim();
  let h = await house();
  if (!h) {
    if (code.length < 6 || code.length > 64) return answer({ why: 'short' }, 400);
    h = await found(code);
    if (!h) return answer({ why: 'again' }, 409);
    await Promise.all(FIRST.map(([title, service, when, note]) => {
      const id = crypto.randomUUID();
      return store().setJSON('show/' + id, { id, title, service, when, note, out: false });
    }));
  } else {
    const hour = 'wrong/' + new Date().toISOString().slice(0, 13) + '/';
    if ((await store().list({ prefix: hour })).blobs.length >= TRIES) return answer({ why: 'later' }, 429);
    if (code.length > 64 || !right(h, code)) {
      await store().set(hour + crypto.randomUUID(), '1');
      return answer({ why: 'wrong' }, 403);
    }
    const { blobs } = await store().list({ prefix: 'wrong/' });
    await Promise.all(blobs.filter(b => !b.key.startsWith(hour)).map(b => store().delete(b.key)));
  }
  remember(context, h);
  return answer({ ok: true });
};

export const config = { path: '/api/enter', method: 'POST', rateLimit: { action: 'rate_limit', aggregateBy: ['ip', 'domain'], windowSize: 60, windowLimit: 10 } };
