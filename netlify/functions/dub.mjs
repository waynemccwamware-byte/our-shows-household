import { answer, house, known } from '../house.mjs';

/** A trial, not to be merged. GET /api/dub?title=: what the Streaming Availability API says of a show's audio and subtitles in the US. The key is the site's own setting DUB_KEY at Netlify, never here. */
export default async (req, context) => {
  const h = await house();
  if (!known(h, context)) return answer({ why: h ? 'code' : 'new' }, 401);
  const title = (new URL(req.url).searchParams.get('title') || '').trim(), key = process.env.DUB_KEY || '';
  if (!key) return answer({ why: 'no key' }, 503);
  if (!title || title.length > 120) return answer({ why: 'title' }, 400);
  const r = await fetch('https://api.movieofthenight.com/v4/shows/search/title?' + new URLSearchParams({ title, country: 'us', series_granularity: 'show' }), { headers: { 'X-API-Key': key }, signal: AbortSignal.timeout(9000) });
  if (!r.ok) return answer({ why: 'source ' + r.status }, 502);
  const all = await r.json();
  return answer((Array.isArray(all) ? all : []).slice(0, 5).map(s => ({ title: s.title, original: s.originalTitle, type: s.showType, year: s.releaseYear || s.firstAirYear, tmdb: s.tmdbId,
    on: ((s.streamingOptions || {}).us || []).filter(o => o.type !== 'rent' && o.type !== 'buy').map(o => ({ service: o.service && o.service.name, type: o.type, addon: o.addon && o.addon.name,
      audio: (o.audios || []).map(a => a.language), subs: (o.subtitles || []).map(x => x.locale && x.locale.language) })) })));
};

export const config = { path: '/api/dub', method: 'GET' };
