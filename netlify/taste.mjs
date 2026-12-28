import { plain } from './pick.mjs';

/**
 * What a streaming service's own record of the household says: {likes: [{title, weight, genres}], watched: [title], upto: {title: the last
 * season they saw, for a series they like}}. It is made on the
 * Mac from the file the service sends, and holds no dates, times or names. Each service has one of its own; a new one takes the old one's place.
 */
export const FROM = ['netflix', 'prime', 'apple', 'pbs'];
const LIKES = 800, WATCHED = 3000;
const text = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n);

/** What is kept of what was sent, or null. */
export function clean(o) {
  if (!o || !Array.isArray(o.likes) || !Array.isArray(o.watched) || o.likes.length > LIKES || o.watched.length > WATCHED) return null;
  const likes = o.likes.map(l => ({ title: text(l && l.title, 120), weight: Math.max(-2, Math.min(2, Number(l && l.weight) || 0)),
    genres: (Array.isArray(l && l.genres) ? l.genres : []).slice(0, 8).map(g => text(g, 30)).filter(Boolean) })).filter(l => l.title && l.weight && l.genres.length);
  const watched = [...new Set(o.watched.map(t => plain(text(t, 120))).filter(Boolean))];
  const upto = {};
  for (const [t, n] of Object.entries(o.upto && typeof o.upto === 'object' ? o.upto : {}).slice(0, LIKES)) if (plain(text(t, 120)) && Number.isInteger(n) && n > 0 && n < 200) upto[plain(text(t, 120))] = n;
  return likes.length || watched.length ? { likes, watched, upto } : null;
}

function most(all) {
  const o = {};
  for (const u of all) for (const t in u) o[t] = Math.max(o[t] || 0, u[t]);
  return o;
}

/** The services' records as one, or null. */
export function together(all) {
  const some = all.filter(Boolean);
  return some.length ? { likes: some.flatMap(t => t.likes), watched: some.flatMap(t => t.watched), upto: most(some.map(t => t.upto || {})) } : null;
}
