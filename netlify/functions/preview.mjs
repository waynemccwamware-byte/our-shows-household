import { answer, house, known, store } from '../house.mjs';
import { KEPT as MIGHT, plain } from '../pick.mjs';
import { preview } from '../preview.mjs';

/**
 * GET /api/preview?might=m12,34: the YouTube video that is a preview of each show on the list, and of those suggestions, for those that
 * have one: {previews: {id: key}, out: [ids of those that play only at YouTube]} (preview.mjs). What was learnt is kept a month, or three days where there was none, since one that is
 * to come gets its trailer late. A few are asked at a time; `more`: ask again. ?why says what each is of.
 */
const KEPT = 'preview/list', AT_ONCE = 5, OLD = 30 * 864e5, NONE = 3 * 864e5, RULES = 2;   // other rules: all are asked again

export default async (req, context) => {
  const h = await house();
  if (!known(h, context)) return answer({ why: h ? 'code' : 'new' }, 401);
  const s = store(), url = new URL(req.url), now = Date.now(), today = new Date(now - 8 * 3600e3).toISOString().slice(0, 10);   // the coast's day
  const ids = (url.searchParams.get('might') || '').split(',').filter(x => /^m?\d{1,9}$/.test(x)).slice(0, 15);
  const [was, { blobs }, might] = await Promise.all([s.get(KEPT, { type: 'json' }), s.list({ prefix: 'show/' }), ids.length ? s.get(MIGHT, { type: 'json' }) : null]);
  const list = (await Promise.all(blobs.map(b => s.get(b.key, { type: 'json' })))).filter(Boolean);
  const all = might ? Object.values(might.days || {}).flatMap(d => d.shows).concat((might.movies && might.movies.shows) || []) : [];
  const picks = ids.map(id => all.filter(x => String(x.id) === id).sort((a, b) => b.season - a.season)[0]).filter(Boolean).map(p => ({ id: p.id, title: p.title, service: p.service, season: p.season, movie: p.movie, when: '' }));
  const key = w => (w.season ? 'might|' + w.id + '|' + w.season : [plain(w.title), w.service, w.when].join('|')), kept = {};
  for (const k in was || {}) if (was[k].rules === RULES && now - was[k].at < 2 * OLD) kept[k] = was[k];
  const due = [...new Map([...list, ...picks].filter(w => plain(w.title) && !(kept[key(w)] && now - kept[key(w)].at < (kept[key(w)].key ? OLD : NONE))).map(w => [key(w), w])).values()], some = due.slice(0, AT_ONCE);
  const got = await Promise.allSettled(some.map(async w => { kept[key(w)] = { ...(await preview(w, today)), at: now, rules: RULES }; })), bad = got.filter(g => g.status === 'rejected');
  if (bad.length) console.log('preview: ' + bad[0].reason.message);
  if (got.length > bad.length) await s.setJSON(KEPT, kept);
  const previews = {}, out = [], why = url.searchParams.has('why') ? [] : undefined;
  for (const w of [...list, ...picks]) { const k = kept[key(w)]; if (k && k.key) { previews[w.id] = k.key; if (k.out) out.push(w.id); } if (why) why.push([w.title, w.service, w.when, '->', k ? k.of || 'not found' : 'not asked'].join(' | ')); }
  return answer({ previews, out, why, more: !bad.length && due.length > some.length });
};

export const config = { path: '/api/preview', method: 'GET' };
