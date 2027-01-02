import { plain, SERVICES } from './pick.mjs';

/**
 * What a title said on the TV may be: {title, kind: 'Series' | 'Movie', year, service, when}, the likeliest first. {@code when} is its first
 * day, if that is still to come. Plain rules, no network, so tools/test-star.mjs can try them. {@code found}: TVmaze's answer; {@code results}: TMDB's.
 */
const MOST = 4;
const like = (said, t) => { const a = plain(said), b = plain(t); return !a || !b ? 0 : a === b ? 2 : (' ' + b + ' ').includes(' ' + a + ' ') ? 0.6 : a.replace(/ /g, '') === b.replace(/ /g, '') ? 1.9 : 0.1; };

export function may(said, found, results, today) {
  const all = [];
  for (const { show: s } of found || []) {
    if (!s || !s.name) continue;
    const at = s.webChannel || s.network || {}, live = s.webChannel || s.status !== 'Ended';
    all.push({ title: s.name, kind: 'Series', day: s.premiered || '', service: live && SERVICES[at.name] || '', fame: (s.weight || 0) / 100 });
  }
  for (const r of results || []) {
    if (r.media_type !== 'tv' && r.media_type !== 'movie' || r.adult) continue;
    const one = { title: r.name || r.title || '', kind: r.media_type === 'tv' ? 'Series' : 'Movie', day: r.first_air_date || r.release_date || '', service: '', fame: Math.min(1, Math.log10((r.vote_count || 0) + 1) / 3.5) };
    const same = one.kind === 'Series' && all.find(a => a.kind === 'Series' && plain(a.title) === plain(one.title) && (!a.day || !one.day || Math.abs(a.day.slice(0, 4) - one.day.slice(0, 4)) <= 1));
    if (same) { same.fame = Math.max(same.fame, one.fame); same.day ||= one.day; } else if (one.title) all.push(one);
  }
  return all.map(a => ({ ...a, score: like(said, a.title) + a.fame })).filter(a => a.score >= 0.4).sort((a, b) => b.score - a.score).slice(0, MOST)
    .map(({ title, kind, day, service }) => ({ title, kind, year: day.slice(0, 4), service, when: day > today ? day : '' }));
}
