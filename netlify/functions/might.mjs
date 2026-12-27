import { answer, house, known, store } from '../house.mjs';
import { pick, plain, slim } from '../pick.mjs';
import { FROM, together } from '../taste.mjs';

/**
 * GET /api/might: up to six shows from the last six months that are like the household's own (pick.mjs). DELETE /api/might/:id
 * turns one down, POST {up} is a thumb up or down for one they have watched, PUT takes either back. The premieres come from TVmaze's free listings (CC BY-SA; it asks to be named, and for no more
 * than 20 questions in 10 seconds): only titles on the list are sent, to learn what kind of show each is. What it said is kept, a
 * day at a time, so most looks ask nothing. A first one, or one after a long while, does a part and says `more`: ask again in 10 s.
 */
const DAYS = 183, AT_ONCE = 16, AGAIN = 12 * 3600e3, KEPT = 'might/kept', NO = 'might/no/', SEEN = 'might/seen/', RULES = 2;   // other rules on what is kept: the days are read again
const ask = async path => {
  const r = await fetch('https://api.tvmaze.com/' + path, { signal: AbortSignal.timeout(7000) });
  if (!r.ok) throw new Error('TVmaze ' + r.status);
  return r.json();
};

export default async (req, context) => {
  const h = await house();
  if (!known(h, context)) return answer({ why: h ? 'code' : 'new' }, 401);
  const id = context.params.id, s = store();
  if (id) {
    if (!/^\d{1,9}$/.test(id)) return answer({ why: 'id' }, 400);
    if (req.method === 'DELETE') await s.set(NO + id, '1');
    else if (req.method === 'PUT') await Promise.all([s.delete(NO + id), s.delete(SEEN + id)]);
    else if (req.method === 'POST') {
      if (!(req.headers.get('content-type') || '').startsWith('application/json')) return answer({ why: 'type' }, 415);
      const up = ((await req.json().catch(() => null)) || {}).up, kept = await s.get(KEPT, { type: 'json' });
      const show = Object.values((kept && kept.days) || {}).flatMap(d => d.shows).find(x => x.id === Number(id));
      if (typeof up !== 'boolean' || !show) return answer({ why: 'show' }, 400);
      await s.setJSON(SEEN + id, { id: show.id, title: show.title, service: show.service, genres: show.genres, up });   // kept when its day is not
    }
    else return answer({ why: 'method' }, 405);
    return answer({ ok: true });
  }
  if (req.method !== 'GET') return answer({ why: 'method' }, 405);

  const [kept, listed, turned, thumbs] = await Promise.all([s.get(KEPT, { type: 'json' }), s.list({ prefix: 'show/' }), s.list({ prefix: NO }), s.list({ prefix: SEEN })]);
  const seen = (await Promise.all(thumbs.blobs.map(b => s.get(b.key, { type: 'json' })))).filter(Boolean);
  const list = (await Promise.all(listed.blobs.map(b => s.get(b.key, { type: 'json' })))).filter(Boolean);
  const taste = together(await Promise.all(FROM.map(f => s.get('taste/' + f, { type: 'json' }))));
  const now = Date.now(), days = (kept && kept.rules === RULES && kept.days) || {}, kinds = (kept && kept.kinds) || {};
  const dates = Array.from({ length: DAYS }, (_, i) => new Date(now - 8 * 3600e3 - i * 864e5).toISOString().slice(0, 10));   // the coast's day
  const due = dates.filter((d, i) => !days[d] || (i < 3 && now - days[d].at > AGAIN));   // the last few are still being filled in
  const strange = [...new Set(list.map(w => plain(w.title)))].filter(t => t && !kinds[t]);

  const titles = strange.slice(0, AT_ONCE), some = due.slice(0, Math.floor((AT_ONCE - titles.length) / 2));
  const got = await Promise.allSettled([
    ...titles.map(async t => {
      const hit = (await ask('search/shows?q=' + encodeURIComponent(t))).map(x => x.show).find(x => plain(x.name) === t || plain(x.name).startsWith(t + ' '));
      kinds[t] = hit ? hit.genres : [];
    }),
    ...some.map(async d => {
      const both = await Promise.all([ask('schedule/web?date=' + d), ask('schedule?country=US&date=' + d)]);
      days[d] = { at: now, shows: both.flat().map(slim).filter(Boolean) };
    }),
  ]);
  const failed = got.some(g => g.status === 'rejected');
  if (got.some(g => g.status === 'fulfilled')) {
    for (const d in days) if (!dates.includes(d)) delete days[d];
    await s.setJSON(KEPT, { rules: RULES, days, kinds });
  }
  const no = turned.blobs.map(b => Number(b.key.slice(NO.length)));
  const picks = pick(dates.flatMap(d => (days[d] ? days[d].shows : [])), list, kinds, no, seen, taste).map(({ score, known, ...p }) => p);
  const at = Math.max(0, ...Object.values(days).map(d => d.at));   // when TVmaze last answered
  return answer({ picks, at, more: !failed && titles.length + some.length < strange.length + due.length });
};

export const config = { path: ['/api/might', '/api/might/:id'], method: ['GET', 'POST', 'PUT', 'DELETE'] };
