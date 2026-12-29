import { plain, SERVICES } from './pick.mjs';
import { ask as tmdb, AT } from './movies.mjs';

/**
 * A show's trailer, or its teaser: a YouTube video that TMDB lists for it. Only for a show that is surely the one on the list: no
 * preview is better than another show's. Plain rules first, so tools/test-preview.mjs can try them.
 */
const NEWISH = 400, NEARBY = 60, KNOWN_BY = 15, TIMES = 10;   // days, days, votes, times the votes
const gap = (a, b) => Math.abs(Date.parse(a) - Date.parse(b)) / 864e5;
const NOT_IT = /audio descri|sign language|\bASL\b|recap/i;

/** The videos to try, best first: in English before another language, a trailer before a teaser, an official one before others, then the newest. */
export function previews(videos) {
  const worth = v => (v.iso_639_1 === 'en' ? 4 : 0) + (v.type === 'Trailer' ? 2 : 0) + (v.official ? 1 : 0);
  return (videos || []).filter(v => v.site === 'YouTube' && /^[\w-]{11}$/.test(v.key) && (v.type === 'Trailer' || v.type === 'Teaser') && !NOT_IT.test(v.name || ''))
    .sort((a, b) => worth(b) - worth(a) || String(b.published_at).localeCompare(String(a.published_at)));
}

/** What the list calls the services TMDB says a show is made for, or streams on in the US. */
export function onto(d) {
  const us = (((d['watch/providers'] || {}).results || {}).US) || {};
  return [...new Set([...(d.networks || []).map(n => SERVICES[n.name] || AT[n.name] || n.name), ...['flatrate', 'free', 'ads'].flatMap(k => us[k] || []).map(p => AT[p.provider_name] || p.provider_name)])];
}
const since = d => d.first_air_date || d.release_date || '';

/** Which season a date is of, or 0: {@code when} is the day it starts. */
export function seasonOf(d, when) {
  const all = (d.seasons || []).filter(s => s.season_number > 0 && s.air_date && when && gap(s.air_date, when) <= NEARBY).sort((a, b) => gap(a.air_date, when) - gap(b.air_date, when));
  return all.length ? all[0].season_number : 0;
}

/** Of the shows of that very name ({@code all}: TMDB's details), the one on the list, or null. */
export function theirs(w, all, today) {
  const lone = some => (some.length === 1 ? some[0] : null), votes = d => d.vote_count || 0;
  const timely = d => !!since(d) && (gap(since(d), w.when) <= NEARBY || seasonOf(d, w.when) > 0);
  const most = some => { const s = [...some].sort((a, b) => votes(b) - votes(a)); return s.length > 1 && votes(s[0]) >= KNOWN_BY && votes(s[0]) >= TIMES * Math.max(1, votes(s[1])) ? s[0] : null; };
  const here = all.filter(d => w.service && onto(d).includes(w.service));
  if (w.when && all.some(timely)) return lone(here.filter(timely)) || lone(all.filter(timely));
  if (here.length) return lone(here) || lone(here.filter(d => since(d) && (since(d) > today || gap(since(d), today) <= NEWISH))) || most(here);
  if (w.when > today) return null;   // still to come, and none is known to be
  const known = all.filter(d => votes(d) >= KNOWN_BY);
  return all.length === 1 ? lone(known) : most(all);
}

const MORE = { append_to_response: 'videos,watch/providers', include_video_language: 'en,null,fr,de,es,it,da,sv,no,tr,ko,ja' };
const details = async (type, id) => ({ ...(await tmdb(type + '/' + id, MORE)), type });

/** 'gone', where YouTube has taken it down (404 or 400); 'out', where it plays only at YouTube (401 or 403); else ''. */
async function state(key) {
  const r = await fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + key), { signal: AbortSignal.timeout(5000) }).catch(() => null);
  return !r ? '' : r.status === 404 || r.status === 400 ? 'gone' : r.status === 401 || r.status === 403 ? 'out' : '';
}

/** {key, out, of}: the video's id at YouTube, whether it plays only there, and what it is of; key '' where there is none. {@code w}: one on the list, or a suggestion ({@code id}, {@code season}). Throws when TMDB is away. */
export async function preview(w, today) {
  let d = null;
  if (w.movie) d = await details('movie', String(w.id).slice(1));
  else {
    if (w.season) {   // a suggested series: TVmaze knows it by IMDb's number too
      const maze = await fetch('https://api.tvmaze.com/shows/' + w.id, { signal: AbortSignal.timeout(5000) }).then(r => (r.ok ? r.json() : null)).catch(() => null), imdb = maze && maze.externals && maze.externals.imdb;
      const hit = imdb && ((await tmdb('find/' + imdb, { external_source: 'imdb_id' })).tv_results || [])[0];
      if (hit) d = await details('tv', hit.id);
    }
    if (!d) {
      const name = plain(w.title), found = ((await tmdb('search/multi', { query: w.title, include_adult: false })).results || [])
        .filter(r => (w.season ? r.media_type === 'tv' : r.media_type === 'tv' || r.media_type === 'movie') && [r.name, r.title, r.original_name, r.original_title].some(t => t && plain(t) === name)).slice(0, 6);
      d = theirs(w, await Promise.all(found.map(r => details(r.media_type, r.id))), today);
    }
  }
  if (!d) return { key: '', of: '' };
  const n = d.type === 'tv' ? w.season || seasonOf(d, w.when) || (w.when > today && d.next_episode_to_air ? d.next_episode_to_air.season_number : 0) : 0;
  const its = n > 0 ? (await tmdb('tv/' + d.id + '/season/' + n + '/videos', { include_video_language: MORE.include_video_language }).catch(() => ({}))).results : [];
  for (const [some, what] of [[its, 'season ' + n], [(d.videos || {}).results, '']]) {   // its season's before any other; of those, one that plays here before one that doesn't
    const three = await Promise.all(previews(some).slice(0, 3).map(async v => ({ v, is: await state(v.key) }))), got = three.find(x => !x.is) || three.find(x => x.is === 'out');
    if (got) return { key: got.v.key, ...(got.is && { out: true }), of: [d.name || d.title, since(d).slice(0, 4), what, got.v.type, got.v.name, got.is].filter(Boolean).join(' | ') };
  }
  return { key: '', of: [d.name || d.title, since(d).slice(0, 4), 'no video'].join(' | ') };
}
