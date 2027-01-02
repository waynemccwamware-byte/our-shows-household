import { answer, house, known } from '../house.mjs';
import { ask } from '../movies.mjs';
import { may } from '../star.mjs';
import { maze } from '../where.mjs';

/** GET /api/star?title=: what a title said or typed on the TV may be (star.mjs), for site/star.html to choose from. It changes nothing. */
export default async (req, context) => {
  const h = await house();
  if (!known(h, context)) return answer({ why: h ? 'code' : 'new' }, 401);
  const title = (new URL(req.url).searchParams.get('title') || '').trim();
  if (!title || title.length > 120) return answer({ why: 'title' }, 400);
  const [found, other] = await Promise.all([maze(title).catch(() => null), ask('search/multi', { query: title, include_adult: false }).catch(() => null)]);
  if (!found && !other) return answer({ why: 'down' }, 502);
  const today = new Date(Date.now() - 8 * 3600e3).toISOString().slice(0, 10);   // the coast's day
  return answer({ shows: may(title, found, other && other.results, today) });
};

export const config = { path: '/api/star', method: 'GET' };
