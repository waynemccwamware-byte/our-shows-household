import { answer, house, known, store } from '../house.mjs';
import { ask as tmdb, kindByTitle, kindsOf, oldest, recent, ROUND } from '../movies.mjs';
import { KEPT, pick, plain, short, slim } from '../pick.mjs';
import { FROM, together } from '../taste.mjs';
import { dubbed } from '../voice.mjs';

/**
 * GET /api/might: up to fifteen shows, movies and series, from the last twelve months (YouTube's free movies: ten years) that are like the household's own (pick.mjs). DELETE /api/might/:id
 * turns one down, POST {up} is a thumb up or down for one they have watched, PUT takes either back. The movies come from TMDB (movies.mjs), the series' premieres from TVmaze's free listings (CC BY-SA; it asks to be named, and for no more
 * than 20 questions in 10 seconds): only titles on the list are sent, to learn what kind of show each is. What it said is kept, a
 * day at a time, so most looks ask nothing. A first one, or one after a long while, does a part and says `more`: ask again in 10 s.
 */
const DAYS = 365, AT_ONCE = 16, AGAIN = 12 * 3600e3, OLD = 150 * 864e5, NO = 'might/no/', SEEN = 'might/seen/', VOICES = 'voice/might', ASKS = 4, RULES = 3;   // other rules on what is kept: the days are read again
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
    if (!/^m?\d{1,9}$/.test(id)) return answer({ why: 'id' }, 400);
    if (req.method === 'DELETE') await s.set(NO + id, '1');
    else if (req.method === 'PUT') await Promise.all([s.delete(NO + id), s.delete(SEEN + id)]);
    else if (req.method === 'POST') {
      if (!(req.headers.get('content-type') || '').startsWith('application/json')) return answer({ why: 'type' }, 415);
      const up = ((await req.json().catch(() => null)) || {}).up, kept = await s.get(KEPT, { type: 'json' });
      const show = Object.values((kept && kept.days) || {}).flatMap(d => d.shows).concat((kept && kept.movies && kept.movies.shows) || []).find(x => String(x.id) === id);
      const its = show && show.lang && ((await s.get(VOICES, { type: 'json' })) || {})[id];
      if (typeof up !== 'boolean' || !show) return answer({ why: 'show' }, 400);
      await s.setJSON(SEEN + id, { id: show.id, title: (its && its.title) || show.title, service: show.service, genres: show.genres, up, at: Date.now() });   // kept when its day is not
    }
    else return answer({ why: 'method' }, 405);
    return answer({ ok: true });
  }
  if (req.method !== 'GET') return answer({ why: 'method' }, 405);

  const [kept, listed, turned, thumbs] = await Promise.all([s.get(KEPT, { type: 'json' }), s.list({ prefix: 'show/' }), s.list({ prefix: NO }), s.list({ prefix: SEEN })]);
  const seen = (await Promise.all(thumbs.blobs.map(b => s.get(b.key, { type: 'json' })))).filter(Boolean);
  const list = (await Promise.all(listed.blobs.map(b => s.get(b.key, { type: 'json' })))).filter(Boolean);
  const taste = together(await Promise.all(FROM.map(f => s.get('taste/' + f, { type: 'json' }))));
  const now = Date.now(), days = (kept && kept.rules === RULES && kept.days) || {}, kindsAt = (kept && now - kept.kindsAt < OLD && kept.kindsAt) || now, kinds = (kept && kept.kindsAt === kindsAt && kept.kinds) || {};
  let movies = kept && kept.rules === RULES && kept.movies;
  const dates = Array.from({ length: DAYS }, (_, i) => new Date(now - 8 * 3600e3 - i * 864e5).toISOString().slice(0, 10));   // the coast's day
  const due = dates.filter((d, i) => !days[d] || (i < 3 && now - days[d].at > AGAIN));   // the last few are still being filled in
  const strange = [...new Set(list.map(w => plain(w.title)))].filter(t => t && !kinds[t]);

  const titles = strange.slice(0, AT_ONCE), some = due.slice(0, Math.floor((AT_ONCE - titles.length) / 2));
  const got = await Promise.allSettled([
    ...titles.map(async t => {
      const hit = (await ask('search/shows?q=' + encodeURIComponent(t))).map(x => x.show).find(x => plain(x.name) === t || plain(x.name).startsWith(t + ' '));
      kinds[t] = hit && hit.genres.length ? hit.genres : await kindByTitle(t).catch(() => []);
    }),
    ...some.map(async d => {
      const both = await Promise.all([ask('schedule/web?date=' + d), ask('schedule?country=US&date=' + d)]);
      days[d] = { at: now, shows: both.flat().map(slim).filter(Boolean) };
    }),
  ]);
  // the movies, twice a day at most; if TMDB is away, those from before do until they are too old to keep
  const day = n => new Date(now - 8 * 3600e3 - n * 864e5).toISOString().slice(0, 10);
  let news = false;
  if (process.env.TMDB_KEY && !(movies && movies.round === ROUND && now - movies.at < AGAIN)) {
    try { movies = { at: now, round: ROUND, shows: await recent(day(DAYS - 1), day(0), short) }; news = true; } catch (e) { console.log('movies: ' + e.message); }
  }
  if (movies && now - movies.at > OLD) movies = null;
  // TMDB lets nothing be kept past 6 months: what a thumb on a movie says of its kinds is asked again before then
  await Promise.all(seen.filter(x => /^m/.test(x.id) && !(now - x.at < OLD)).slice(0, 5).map(async x => {
    try { const m = await tmdb('movie/' + x.id.slice(1)); Object.assign(x, { title: m.title, genres: kindsOf(m), at: now }); await s.setJSON(SEEN + x.id, x); } catch (e) { console.log('movie again: ' + e.message); }
  }));
  const failed = got.some(g => g.status === 'rejected');
  if (news || got.some(g => g.status === 'fulfilled')) {
    for (const d in days) if (!dates.includes(d)) delete days[d];
    await s.setJSON(KEPT, { rules: RULES, days, kinds, kindsAt, movies: movies || null });
  }
  const no = turned.blobs.map(b => b.key.slice(NO.length)).map(x => (x[0] === 'm' ? x : Number(x)));
  const kin = dates.flatMap(d => (days[d] ? days[d].shows : [])).concat((movies && movies.shows.filter(m => m.since >= oldest(m.service, day(DAYS - 1), day(0)))) || []);
  // those not in English that would be offered if they can be heard in it: asked a few at a time, and kept (voice.mjs)
  const heard = (await s.get(VOICES, { type: 'json' })) || {}, voices = {};
  for (const x in heard) if (now - heard[x].at < (heard[x].how === 'dub' ? 90 : 14) * 864e5) voices[x] = heard[x];
  const fresh = () => kin.map(x => (voices[x.id] && voices[x.id].title ? { ...x, title: voices[x.id].title } : x));
  const unasked = () => pick(fresh(), list, kinds, no, seen, taste, voices, true).filter(p => p.lang && !voices[p.id]);
  const ears = await Promise.allSettled(unasked().slice(0, ASKS).map(async p => { voices[p.id] = { ...(await dubbed(p)), at: now }; })), deaf = ears.filter(g => g.status === 'rejected');
  if (deaf.length) console.log('voice: ' + deaf[0].reason.message);
  if (ears.length > deaf.length) await s.setJSON(VOICES, voices);
  const picks = pick(fresh(), list, kinds, no, seen, taste, voices).map(({ score, known, ...p }) => ({ ...p, ...(p.lang && { how: 'dub' }) }));
  const at = Math.max(0, ...Object.values(days).map(d => d.at));   // when TVmaze last answered
  // ?why: whether the movies came, for when they don't show
  const why = new URL(req.url).searchParams.has('why') ? { key: !!process.env.TMDB_KEY, movies: movies ? movies.shows.map(m => [m.title, m.service, m.since, m.rating, m.genres.join('/'), m.lang || ''].join(' | ')) : null, heard: fresh().filter(x => x.lang && voices[x.id]).map(x => [x.title, x.service, x.lang, voices[x.id].how || 'not known'].join(' | ')), others: kin.filter(x => x.lang).length, thumbs: { up: seen.filter(x => x.up).length, down: seen.filter(x => !x.up).length, never: no.length } } : undefined;
  return answer({ picks, at, why, more: !failed && (titles.length + some.length < strange.length + due.length || !deaf.length && unasked().length > 0) });
};

export const config = { path: ['/api/might', '/api/might/:id'], method: ['GET', 'POST', 'PUT', 'DELETE'] };
