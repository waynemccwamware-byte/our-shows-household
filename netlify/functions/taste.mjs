import { answer, house, known, store } from '../house.mjs';
import { clean, FROM } from '../taste.mjs';

/** PUT /api/taste/netflix (or prime, apple, pbs): keeps what that service's record says of the household (taste.mjs). DELETE forgets it. GET says how much is kept. */
export default async (req, context) => {
  const h = await house();
  if (!known(h, context)) return answer({ why: h ? 'code' : 'new' }, 401);
  const from = context.params.from, s = store();
  if (!FROM.includes(from)) return answer({ why: 'from' }, 400);
  if (req.method === 'DELETE') { await s.delete('taste/' + from); return answer({ ok: true }); }
  if (req.method === 'PUT') {
    if (!(req.headers.get('content-type') || '').startsWith('application/json')) return answer({ why: 'type' }, 415);
    const t = clean(await req.json().catch(() => null));
    if (!t) return answer({ why: 'taste' }, 400);
    await s.setJSON('taste/' + from, t);
  }
  const t = await s.get('taste/' + from, { type: 'json' });
  return answer({ likes: t ? t.likes.length : 0, watched: t ? t.watched.length : 0 });
};

export const config = { path: '/api/taste/:from', method: ['GET', 'PUT', 'DELETE'] };
