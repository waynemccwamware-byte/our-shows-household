import { plain } from './pick.mjs';

/**
 * Recent movies, from TMDB (themoviedb.org), which wants its logo and notice shown and nothing kept past 6 months. The key is the
 * site's own setting TMDB_KEY at Netlify, never here. Without one there are no movies, and the series carry on.
 */
/** The services as TMDB names them, and as the list does. Only what comes with the service: nothing to rent or buy. */
export const AT = { 'Netflix': 'Netflix', 'Netflix Standard with Ads': 'Netflix', 'Amazon Prime Video': 'Prime', 'Amazon Prime Video with Ads': 'Prime', 'Hulu': 'Hulu', 'Disney Plus': 'Disney+',
  'Apple TV': 'Apple', 'Apple TV+': 'Apple', 'Apple TV Plus': 'Apple', 'HBO Max': 'HBO', 'Max': 'HBO', 'PBS': 'PBS', 'PBS Masterpiece Amazon Channel': '', 'Tubi TV': 'Tubi', 'Tubi': 'Tubi' };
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

/** Those out since {@code from}, on the services here, the best known first. */
export async function recent(from, to, short) {
  const all = (await ask('watch/providers/movie', { watch_region: 'US' })).results, ids = {};
  for (const p of all) if (AT[p.provider_name]) (ids[AT[p.provider_name]] ||= []).push(p.provider_id);
  const out = new Map();
  await Promise.all(Object.entries(ids).flatMap(([service, of]) => Array.from({ length: PAGES + 1 }, async (_, i) => {
    const got = await ask('discover/movie', { watch_region: 'US', with_watch_providers: of.join('|'), with_watch_monetization_types: 'flatrate|free|ads', 'primary_release_date.gte': from,
      'primary_release_date.lte': to, 'vote_count.gte': VOTES, with_original_language: i < PAGES ? 'en' : OTHER, include_adult: false, sort_by: 'popularity.desc', page: i < PAGES ? i + 1 : 1 });
    for (const m of got.results || []) { const x = movie(m, service, short); if (x && (!out.has(x.id) || service < out.get(x.id).service)) out.set(x.id, x); }
  })));
  return [...out.values()];
}

/** What kind a movie on their list is, by its title: only a whole match counts. */
export async function kindByTitle(title) {
  const hit = ((await ask('search/movie', { query: title, include_adult: false })).results || []).find(m => plain(m.title) === title);
  return hit ? kindsOf(hit) : [];
}
