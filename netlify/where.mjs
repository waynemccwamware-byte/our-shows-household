import { plain, SERVICES } from './pick.mjs';
import { match } from './dates.mjs';
import { ask, AT } from './movies.mjs';
import { pbs, pbsPage, reader } from './find.mjs';
import { better, fix, near, ofKept, ofTmdb, ofTvmaze } from './names.mjs';

/**
 * Which service has a show, when the list doesn't say. PBS's own page of that name comes first (TMDB hardly knows PBS); then a show
 * TVmaze has as new or still to come, since a list like this is mostly of those; then TMDB's "where to watch" (JustWatch's, which asks
 * to be named), for where the rest stream now. A title must match whole. No answer is better than a wrong one.
 */
/** On more than one, the first of these (Dad's order, 27 Dec 2026, as far as Hulu). */
export const ORDER = ['PBS', 'Netflix', 'Apple', 'HBO', 'Hulu', 'Prime', 'Disney+', 'Peacock', 'Paramount+', 'Tubi', 'BritBox', 'Acorn', 'AMC+', 'MGM+', 'Starz'];
/** Those movies.mjs doesn't suggest from, but a show may be on. A channel bought through another service is not that service. */
const ALSO = { 'Peacock Premium': 'Peacock', 'Peacock Premium Plus': 'Peacock', 'Paramount Plus': 'Paramount+', 'Paramount Plus Essential': 'Paramount+', 'Paramount Plus Premium': 'Paramount+',
  'BritBox': 'BritBox', 'Acorn TV': 'Acorn', 'AcornTV': 'Acorn', 'AMC+': 'AMC+', 'AMC Plus': 'AMC+', 'MGM Plus': 'MGM+', 'MGM+': 'MGM+', 'Starz': 'Starz' };
const NEW = 400, KNOWN = 15;   // days, and votes: a new one that people have seen is meant before an old one of its name
const MUCH = 10;   // times as many votes: the one everybody means by that name

const ago = today => new Date(Date.parse(today + 'T12:00:00Z') - NEW * 864e5).toISOString().slice(0, 10);

/** The service of a show of that name that is new, or announced: the newest, by TVmaze, or ''. */
export function fresh(title, found, today) {
  const here = (found || []).map(x => x.show).filter(s => plain(title) && plain(s.name) === plain(title) && (!s.language || s.language === 'English')).map(s => {
    const at = s.webChannel || s.network || {}, abroad = !!at.country && at.country.code !== 'US';
    return { service: abroad ? '' : SERVICES[at.name] || '', since: s.premiered || (s.status === 'In Development' ? '9999' : '') };
  }).filter(s => s.service && s.since >= ago(today)).sort((a, b) => b.since.localeCompare(a.since));
  return here.length ? here[0].service : '';
}

/** Of a search's results, those of that very name; only the one everybody means, where there is one. */
export function named(title, results, today) {
  const all = (results || []).filter(r => (r.media_type === 'tv' || r.media_type === 'movie') && plain(title) && [r.name, r.title].some(t => plain(t) === plain(title)))
    .sort((a, b) => (b.vote_count || 0) - (a.vote_count || 0));
  const late = all.filter(r => (r.first_air_date || r.release_date || '') >= ago(today) && r.vote_count >= KNOWN);
  if (late.length === 1) return late;
  return all.length > 1 && (all[0].vote_count || 0) >= MUCH * Math.max(1, all[1].vote_count || 0) ? all.slice(0, 1) : all;
}

/** What TMDB says of one show in the US: {service, all}, or {why: 'rent' | 'none'}. */
export function on(us) {
  const has = k => (us && us[k]) || [], at = ['flatrate', 'free', 'ads'].flatMap(has).map(p => AT[p.provider_name] || ALSO[p.provider_name]);
  const all = ORDER.filter(s => at.includes(s));
  return all.length ? { service: all[0], all } : { why: has('rent').length + has('buy').length ? 'rent' : 'none' };
}

/** One answer for all of a name: they must agree, or it is 'two'. */
export function agree(said) {
  if (!said.length) return { why: 'none' };
  return said.every(s => s.service === said[0].service) ? said[0] : { why: 'two', all: said.flatMap(s => s.all || []) };
}

/** TVmaze's channel for a show, if it is one here; not where an old show was first on the air. */
export function channel(title, found) {
  const hit = match({ title, service: '' }, found || []), s = hit && hit.sure && hit.show;
  return s && (s.webChannel || s.status !== 'Ended') ? SERVICES[(s.webChannel || s.network || {}).name] || '' : '';
}

export async function maze(title) {
  const r = await fetch('https://api.tvmaze.com/search/shows?q=' + encodeURIComponent(title), { signal: AbortSignal.timeout(5000) });
  if (!r.ok) throw new Error('TVmaze ' + r.status);
  return r.json();
}
async function tmdb(title, today) {
  const results = (await ask('search/multi', { query: title, include_adult: false })).results || [], same = named(title, results, today).slice(0, 4);
  const said = agree(await Promise.all(same.map(async r => on(((await ask(r.media_type + '/' + r.id + '/watch/providers')).results || {}).US))));
  return { said, results };
}

/** Every service here that TVmaze has a show of that name on, old or new. */
export const channels = (title, found) => (found || []).map(x => x.show).filter(s => plain(s.name) === plain(title)).flatMap(s => [s.webChannel, s.network]).map(c => c && SERVICES[c.name]).filter(Boolean);

/** Whether the list's service is wrong: one we can tell of, and not among those the show is on. Without one, any found will do. */
export const wrong = (listed, o) => !!o.service && (!listed || (ORDER.includes(listed) || Object.values(SERVICES).includes(listed)) && !o.all.includes(listed));

/**
 * {service, all}: the one to go to, and all it is on. Or {why: 'rent' | 'two' | 'none' | 'down'}. {@code search}: TVmaze's answer for the title, if
 * it was asked already. {@code kept}: gives what "Shows you might like" keeps; with it a name that finds nothing is looked at too:
 * {@code fix}, the right way to write it (the service is then that one's), or {@code near}, up to three it may have been.
 */
export async function where(title, search = maze(title), kept = null) {
  const today = new Date(Date.now() - 8 * 3600e3).toISOString().slice(0, 10);   // the coast's day
  const [page, found, { said, results }] = await Promise.all([reader(5000)(pbsPage(title)), search.catch(() => null), tmdb(title, today).catch(() => ({ said: { why: 'down' }, results: [] }))]);
  const service = pbs(title, page) ? 'PBS' : fresh(title, found, today) || said.service || channel(title, found);
  const got = service ? { service, all: [...new Set([service, ...(said.all || []), ...channels(title, found)])] } : { why: said.why };
  if (!kept || got.why === 'down') return got;
  let all = [...ofTvmaze(title, found), ...ofTmdb(results)], right = fix(title, all);
  if (!right && service) return got;
  if (!right && got.why === 'two') { const other = better(title, all); return other.length ? { ...got, near: other } : got; }
  if (!right) {
    all = all.concat(ofKept(await kept().catch(() => null)));
    right = fix(title, all);
    if (!right && !near(title, all).length) {   // by its longest words, then
      const words = plain(title).split(' ').filter(w => w.length > 3).sort((a, b) => b.length - a.length).slice(0, 2);
      if (words.length > 1) all = all.concat((await Promise.all(words.map(w => maze(w).catch(() => [])))).flatMap(f => ofTvmaze('', f)));
      right = fix(title, all);
    }
  }
  if (right) {   // put right by itself only when that finds it: else it may be another, and they are asked
    const its = service ? got : await where(right);
    if (its.service) return { ...its, fix: right };
    all = all.concat(ofKept(await kept().catch(() => null)));
  }
  const maybe = near(title, all);
  return maybe.length ? { ...got, near: maybe } : got;
}
