import { plain } from './pick.mjs';
import { ask as tmdb, tongue } from './movies.mjs';

/**
 * What a show is spoken in, and whether it can be heard in English. The language is TMDB's; the audio is the Streaming Availability
 * API's (movieofthenight.com), whose key is the site's own setting DUB_KEY at Netlify, never here: 1,000 questions a month, then none.
 * Without a key, or an answer, a show has only its language. Plain rules first, so tools/test-voice.mjs can try them.
 */
/** What the list calls a service, by that API's names. A channel bought through another service is not that service. */
const OURS = { 'Netflix': 'Netflix', 'Prime Video': 'Prime', 'Apple TV': 'Apple', 'Apple TV+': 'Apple', 'HBO Max': 'HBO', 'Max': 'HBO', 'Hulu': 'Hulu', 'PBS': 'PBS', 'Disney+': 'Disney+', 'Tubi': 'Tubi', 'Peacock': 'Peacock',
  'Paramount+': 'Paramount+', 'BritBox': 'BritBox', 'Acorn TV': 'Acorn', 'AMC+': 'AMC+', 'MGM+': 'MGM+', 'Starz': 'Starz' };


const at = (show, service) => ((show.streamingOptions || {}).us || []).filter(o => !o.addon && o.type !== 'rent' && o.type !== 'buy' && o.service && OURS[o.service.name] === service);

/**
 * 'dub', 'sub' or '' (not known), for a show not in English. English counts only beside another language: PBS, Hulu and some others
 * say "English" and nothing else of shows that are in French or Japanese (tried on 22, 29 Dec 2026).
 */
export function heard(show, service) {
  const options = at(show, service).map(o => ({ audio: new Set((o.audios || []).map(a => a.language)), text: (o.subtitles || []).some(s => s.locale && s.locale.language === 'eng') }));
  if (options.some(o => o.audio.has('eng') && o.audio.size > 1)) return 'dub';
  return options.some(o => o.audio.size && !o.audio.has('eng') && o.text) ? 'sub' : '';
}

/** Of a search's shows, those meant: of that very name, on that service; then a longer name; then the only one found, which it knows by another. */
export function meant(title, service, found) {
  const here = (found || []).filter(s => at(s, service).length), name = plain(title), called = s => [plain(s.title), plain(s.originalTitle)];
  const same = here.filter(s => called(s).includes(name));
  if (same.length) return same;
  const longer = here.filter(s => called(s).some(t => t.startsWith(name + ' ')));
  if (longer.length) return longer.length === 1 ? longer : [];
  return found && found.length === 1 ? here : [];
}

/** One language for all of a name, or null: they must agree. */
export const agreed = langs => (langs.length && langs.every(l => l === langs[0]) ? langs[0] : null);

async function source(path, params) {
  const key = process.env.DUB_KEY;
  if (!key) throw new Error('no key');
  const r = await fetch('https://api.movieofthenight.com/v4/shows/' + path + '?' + new URLSearchParams({ country: 'us', series_granularity: 'show', ...params }), { headers: { 'X-API-Key': key }, signal: AbortSignal.timeout(8000) });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('audio ' + r.status);
  return r.json();
}

/** For one on the list: {lang, how}; lang '' is English, or not known. Throws when a source is away, so it is asked again. */
export async function spoken(title, service) {
  const hits = service ? meant(title, service, await source('search/title', { title })) : [];
  if (hits.length) {
    const langs = await Promise.all(hits.slice(0, 4).map(async s => tongue((await tmdb(s.tmdbId)).original_language))), lang = agreed(langs) || '';
    return { lang, how: lang ? agreed(hits.map(s => heard(s, service))) || '' : '' };
  }
  const same = ((await tmdb('search/multi', { query: title, include_adult: false })).results || []).filter(r => (r.media_type === 'tv' || r.media_type === 'movie') && [r.name, r.title].some(t => plain(t) === plain(title)));
  return { lang: agreed(same.map(r => tongue(r.original_language))) || '', how: '' };
}

/** For a suggestion not in English: {how: 'dub', 'sub' or '', title}. A series' title is its English one: TVmaze has the original, and what they watched goes by the English. */
export async function dubbed(p) {
  if (p.movie) { const s = await source('movie/' + String(p.id).slice(1), {}); return { how: s ? heard(s, p.service) : '' }; }
  const hits = meant(p.title, p.service, await source('search/title', { title: p.title, show_type: 'series' }));
  return { how: agreed(hits.map(s => heard(s, p.service))) || '', ...(hits.length === 1 && hits[0].title && { title: hits[0].title }) };
}
