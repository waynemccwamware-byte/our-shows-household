import { plain } from './pick.mjs';

/**
 * Recent movies, from TMDB (themoviedb.org), which wants its logo and notice shown and nothing kept past 6 months. The key is the
 * site's own setting TMDB_KEY at Netlify, never here. Without one there are no movies, and the series carry on.
 */
/** The services as TMDB names them, and as the list does. Only what comes with the service: nothing to rent or buy. */
export const AT = { 'Netflix': 'Netflix', 'Netflix Standard with Ads': 'Netflix', 'Amazon Prime Video': 'Prime', 'Amazon Prime Video with Ads': 'Prime', 'Hulu': 'Hulu', 'Disney Plus': 'Disney+',
  'Apple TV': 'Apple', 'Apple TV+': 'Apple', 'Apple TV Plus': 'Apple', 'HBO Max': 'HBO', 'Max': 'HBO', 'PBS': 'PBS', 'PBS Masterpiece Amazon Channel': '', 'Tubi TV': 'Tubi', 'Tubi': 'Tubi', 'YouTube Free': 'YouTube' };   // YouTube's own free movies, without ads under Premium; 'YouTube' alone is what it rents and sells
const KIND = { 28: 'Action', 12: 'Adventure', 16: 'Animation', 35: 'Comedy', 80: 'Crime', 99: 'Documentary', 18: 'Drama', 10751: 'Family', 14: 'Fantasy', 36: 'History', 27: 'Horror',
  10402: 'Music', 9648: 'Mystery', 10749: 'Romance', 878: 'Science-Fiction', 53: 'Thriller', 10752: 'War', 37: 'Western' };
const CODES = { cn: 'Cantonese', zh: 'Chinese', nb: 'Norwegian', xx: '' };
/** 'French' for fr; '' for English, or none. */
export function tongue(code) {
  if (!code || code === 'en') return '';
  if (code in CODES) return CODES[code];
  try { const name = new Intl.DisplayNames(['en'], { type: 'language' }).of(code); return name === code ? '' : name; } catch (e) { return ''; }
}
const VOTES = 15, PAGES = 4;
/** YouTube's free movies are mostly older ones, so they alone may be up to ten years old (Wayne, 2 Jan 2027), and must be better liked than a new one, by more people. */
const TUBE = { service: 'YouTube', years: 10, votes: 150, rating: 6.8, pages: 5 };
/** What is kept of the movies is of this version: another is asked for at once. */
export const ROUND = 2;
/** The first day a movie may be from, {@code from} being that of the other services' and {@code to} today. */
export const oldest = (service, from, to) => (service === TUBE.service ? (Number(to.slice(0, 4)) - TUBE.years) + to.slice(4).replace('-02-29', '-02-28') : from);
/** Other languages asked for: those that are often dubbed here. */
const OTHER = 'fr|es|de|it|da|sv|no|nl|pt|ko|ja|pl|fi|is|tr|he';

export const kindsOf = m => (m.genre_ids || (m.genres || []).map(g => g.id)).map(g => KIND[g]).filter(Boolean);

/** A movie as kept, like a series in pick.mjs, or null. */
export function movie(m, service, short) {
  if (!m || !m.id || !m.title || !m.release_date || m.adult || (m.original_language !== 'en' && !tongue(m.original_language)) || (m.vote_count || 0) < VOTES) return null;
  return { id: 'm' + m.id, movie: true, title: m.title, service, season: 1, since: m.release_date, genres: kindsOf(m), rating: Math.round((m.vote_average || 0) * 10) / 10, known: 100, about: short(m.overview || ''), ...(tongue(m.original_language) && { lang: tongue(m.original_language) }) };
}

export async function ask(path, params = {}) {
  const key = process.env.TMDB_KEY || '', q = new URLSearchParams(params), long = key.length > 60;
  if (!key) throw new Error('no key');
  if (!long) q.set('api_key', key);
  const r = await fetch('https://api.themoviedb.org/3/' + path + '?' + q, { headers: long ? { Authorization: 'Bearer ' + key } : {}, signal: AbortSignal.timeout(7000) });
  if (!r.ok) throw new Error('TMDB ' + r.status);   // never the address: the key is in it
  return r.json();
}

/** Those out since {@code from} (YouTube's: {@link oldest}), on the services here, the best known first. */
export async function recent(from, to, short) {
  const all = (await ask('watch/providers/movie', { watch_region: 'US' })).results, ids = {};
  for (const p of all) if (AT[p.provider_name]) (ids[AT[p.provider_name]] ||= []).push(p.provider_id);
  const out = new Map(), asks = Object.entries(ids).flatMap(([service, of]) => Array.from({ length: service === TUBE.service ? TUBE.pages : PAGES + 1 }, (_, i) => [service, of, i]));
  await Promise.all(asks.map(async ([service, of, i]) => {
    const tube = service === TUBE.service, here = i < PAGES || tube;
    const got = await ask('discover/movie', { watch_region: 'US', with_watch_providers: of.join('|'), with_watch_monetization_types: 'flatrate|free|ads', 'primary_release_date.gte': oldest(service, from, to),
      'primary_release_date.lte': to, 'vote_count.gte': tube ? TUBE.votes : VOTES, ...(tube && { 'vote_average.gte': TUBE.rating }), with_original_language: here ? 'en' : OTHER, include_adult: false, sort_by: 'popularity.desc', page: here ? i + 1 : 1 });
    for (const m of got.results || []) { const x = movie(m, service, short); if (x && (!out.has(x.id) || service < out.get(x.id).service)) out.set(x.id, x); }
  }));
  console.log('movies: ' + Object.keys(ids).sort().map(k => k + ' ' + [...out.values()].filter(x => x.service === k).length).join(', '));
  return [...out.values()];
}

/** What kind a movie on their list is, by its title: only a whole match counts. */
export async function kindByTitle(title) {
  const hit = ((await ask('search/movie', { query: title, include_adult: false })).results || []).find(m => plain(m.title) === title);
  return hit ? kindsOf(hit) : [];
}
