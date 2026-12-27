import { answer, house, known, store } from '../house.mjs';
import { find, reader } from '../find.mjs';

/** GET /api/page/:id: the show's own page at its service (find.mjs), or ''. It changes nothing: the page asks once a show is added, and saves it. */
export default async (req, context) => {
  const h = await house();
  if (!known(h, context)) return answer({ why: h ? 'code' : 'new' }, 401);
  const id = context.params.id;
  if (!/^[0-9a-f-]{36}$/.test(id)) return answer({ why: 'id' }, 400);
  const w = await store().get('show/' + id, { type: 'json' });
  if (!w) return answer({ why: 'gone' }, 404);
  return answer({ link: w.link || await find(w, reader()) });
};

export const config = { path: '/api/page/:id', method: 'GET' };
