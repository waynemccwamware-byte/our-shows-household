import { answer, house, known } from '../house.mjs';
import { where } from '../where.mjs';

/** GET /api/where?title=: the service a show is on (where.mjs). It changes nothing: the page asks when a show is added without one, and saves it. */
export default async (req, context) => {
  const h = await house();
  if (!known(h, context)) return answer({ why: h ? 'code' : 'new' }, 401);
  const title = (new URL(req.url).searchParams.get('title') || '').trim();
  if (!title || title.length > 120) return answer({ why: 'title' }, 400);
  return answer(await where(title));
};

export const config = { path: '/api/where', method: 'GET' };
