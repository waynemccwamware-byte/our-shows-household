import { plain, SERVICES } from './pick.mjs';
import { match } from './dates.mjs';
import { ask, AT } from './movies.mjs';

/**
 * Which service has a show, when the list doesn't say: TMDB's "where to watch" (JustWatch's, which asks to be named), for where it
 * streams now; then TVmaze, for one that is still to come. A title must match whole. No answer is better than a wrong one.
 */
/** On more than one, the first of these (Dad's order, 27 Dec 2026, as far as Hulu). */
export const ORDER = ['PBS', 'Netflix', 'Apple', 'HBO', 'Hulu', 'Prime', 'Disney+', 'Peacock', 'Paramount+', 'Tubi', 'BritBox', 'Acorn', 'AMC+', 'MGM+', 'Starz'];
/** Those movies.mjs doesn't suggest from, but a show may be on. A channel bought through another service is not that service. */
const ALSO = { 'Peacock Premium': 'Peacock', 'Peacock Premium Plus': 'Peacock', 'Paramount Plus': 'Paramount+', 'Paramount Plus Essential': 'Paramount+', 'Paramount Plus Premium': 'Paramount+',
  'BritBox': 'BritBox', 'Acorn TV': 'Acorn', 'AcornTV': 'Acorn', 'AMC+': 'AMC+', 'AMC Plus': 'AMC+', 'MGM Plus': 'MGM+', 'MGM+': 'MGM+', 'Starz': 'Starz' };
const MUCH = 10;   // times as many votes: the one everybody means by that name

/** Of a search's results, those of that very name; only the one everybody means, where there is one. */
export function named(title, results) {
  const all = (results || []).filter(r => (r.media_type === 'tv' || r.media_type === 'movie') && plain(title) && [r.name, r.title].some(t => plain(t) === plain(title)))
    .sort((a, b) => (b.vote_count || 0) - (a.vote_count || 0));
  return all.length > 1 && (all[0].vote_count || 0) >= MUCH * Math.max(1, all[1].vote_count || 0) ? all.slice(0, 1) : all;
}

/** What TMDB says of one show in the US: {service}, or {why: 'rent' | 'none'}. */
export function on(us) {
  const has = k => (us && us[k]) || [], at = ['flatrate', 'free', 'ads'].flatMap(has).map(p => AT[p.provider_name] || ALSO[p.provider_name]);
  const service = ORDER.find(s => at.includes(s));
  return service ? { service } : { why: has('rent').length + has('buy').length ? 'rent' : 'none' };
}

/** One answer for all of a name: they must agree, or it is 'two'. */
export function agree(said) {
  if (!said.length) return { why: 'none' };
  return said.every(s => s.service === said[0].service) ? said[0] : { why: 'two' };
}

/** TVmaze's channel for a show, if it is one here; not where an old show was first on the air. */
export function channel(title, found) {
  const hit = match({ title, service: '' }, found || []), s = hit && hit.sure && hit.show;
  return s && (s.webChannel || s.status !== 'Ended') ? SERVICES[(s.webChannel || s.network || {}).name] || '' : '';
}

/** {service}, or {why: 'rent' | 'two' | 'none' | 'down'}. */
export async function where(title) {
  let said = { why: 'down' };
  try {
    const same = named(title, (await ask('search/multi', { query: title, include_adult: false })).results).slice(0, 4);
    said = agree(await Promise.all(same.map(async r => on(((await ask(r.media_type + '/' + r.id + '/watch/providers')).results || {}).US))));
  } catch (e) { /* TVmaze may know */ }
  if (said.service || said.why === 'two') return said;
  try {
    const r = await fetch('https://api.tvmaze.com/search/shows?q=' + encodeURIComponent(title), { signal: AbortSignal.timeout(5000) });
    const service = r.ok && channel(title, await r.json());
    if (service) return { service };
  } catch (e) { /* then as TMDB said */ }
  return said;
}
