import { answer, house, known, store } from '../house.mjs';
import { judge, match } from '../dates.mjs';
import { KEPT } from '../pick.mjs';
import { find, reader } from '../find.mjs';
import { where, wrong } from '../where.mjs';

/**
 * GET /api/dates/:id: whether TVmaze (as in might.mjs) has the same date for one show on the list. It changes nothing: the page asks for
 * one show at a time, shows what moved, and saves only when told to. TVmaze allows 20 questions in 10 seconds; `busy` means ask again.
 */
const ask = async path => {
  const r = await fetch('https://api.tvmaze.com/' + path, { signal: AbortSignal.timeout(7000) });
  if (!r.ok) throw Object.assign(new Error('TVmaze ' + r.status), { busy: r.status === 429 });
  return r.json();
};

export default async (req, context) => {
  const h = await house();
  if (!known(h, context)) return answer({ why: h ? 'code' : 'new' }, 401);
  const id = context.params.id;
  if (!/^[0-9a-f-]{36}$/.test(id)) return answer({ why: 'id' }, 400);
  const w = await store().get('show/' + id, { type: 'json' });
  if (!w) return answer({ why: 'gone' }, 404);
  const today = new Date(Date.now() - 8 * 3600e3).toISOString().slice(0, 10);   // the coast's day
  const seek = w.link || !w.service ? '' : find(w, reader());   // its own page, for Watch
  const search = ask('search/shows?q=' + encodeURIComponent(w.title));
  const at = where(w.title, search, w.named === w.title ? null : () => store().get(KEPT, { type: 'json' })).catch(() => ({}));   // its service, where the list has none or another; and its name, unless they keep theirs
  try {
    const hit = match(w, await search);
    const said = hit ? judge(w, await ask('shows/' + hit.show.id + '?embed[]=nextepisode&embed[]=seasons'), hit.sure, today) : { is: 'unknown' }, page = await seek, on = await at;
    return answer({ ...said, ...(page && { link: page }), ...(wrong(w.service, on) && { service: on.service }), ...(on.fix && { near: [{ title: on.fix }] }), ...(on.near && { near: on.near }) });
  } catch (e) {
    return answer({ why: e.busy ? 'busy' : 'down' }, 503);
  }
};

export const config = { path: '/api/dates/:id', method: 'GET' };
