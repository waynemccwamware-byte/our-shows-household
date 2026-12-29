import { answer, house, known, store } from '../house.mjs';
import { plain } from '../pick.mjs';
import { spoken } from '../voice.mjs';

/**
 * GET /api/voice: what each show on the list is spoken in, for those not in English: {id: {lang, how}} (voice.mjs). What was learnt is kept, by name
 * and service, so most looks ask nothing. A few are asked at a time; `more`: ask again. What they said themselves (a show's `voice`) is the page's to put first.
 */
const KEPT = 'voice/list', AT_ONCE = 4, OLD = 90 * 864e5, UNSURE = 14 * 864e5;

export default async (req, context) => {
  const h = await house();
  if (!known(h, context)) return answer({ why: h ? 'code' : 'new' }, 401);
  const s = store(), [was, { blobs }] = await Promise.all([s.get(KEPT, { type: 'json' }), s.list({ prefix: 'show/' })]);
  const list = (await Promise.all(blobs.map(b => s.get(b.key, { type: 'json' })))).filter(Boolean), now = Date.now(), kept = {};
  const key = w => plain(w.title) + '|' + w.service;
  for (const w of list) { const k = was && was[key(w)]; if (k && now - k.at < (k.lang && k.how !== 'dub' ? UNSURE : OLD)) kept[key(w)] = k; }
  const due = [...new Map(list.filter(w => plain(w.title) && !kept[key(w)]).map(w => [key(w), w])).values()], some = due.slice(0, AT_ONCE);
  const got = await Promise.allSettled(some.map(async w => { kept[key(w)] = { ...(await spoken(w.title, w.service)), at: now }; }));
  const bad = got.filter(g => g.status === 'rejected');
  if (bad.length) console.log('voice: ' + bad[0].reason.message);
  for (const [i, g] of got.entries()) if (g.status === 'rejected' && was && was[key(some[i])]) kept[key(some[i])] = was[key(some[i])];   // the old answer until there is a new one
  if (got.length > bad.length) await s.setJSON(KEPT, kept);
  const voices = {};
  for (const w of list) { const k = kept[key(w)]; if (k && k.lang) voices[w.id] = { lang: k.lang, how: k.how }; }
  return answer({ voices, more: !bad.length && due.length > some.length });
};

export const config = { path: '/api/voice', method: 'GET' };
