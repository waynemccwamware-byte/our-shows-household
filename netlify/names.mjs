import { plain, SERVICES } from './pick.mjs';

/**
 * A name typed not quite right: what the list may have meant. Plain rules, no network, so tools/test-names.mjs can try them.
 * A candidate is {title, service, fame: 0 to 1, aka: found by another of its names}.
 */
const LEAST = 0.85, MOST = 3, FAME = 0.3, HERE = 0.15, PART = 0.6, AKA = 0.56;
/** Letters and digits only: what is left when apostrophes, capitals, spaces and accents don't count. */
const squash = t => String(t || '').toLowerCase().replace(/&/g, 'and').normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '');
const even = t => String(t || '').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2013\u2014]/g, '-').trim();
const shouts = t => t.length > 4 && /[A-Z]/.test(t) && t === t.toUpperCase();

/** Letters added, dropped, changed, or two swapped. */
export function slips(a, b) {
  let two = [], one = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(one[j] + 1, row[j - 1] + 1, one[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], two[j - 2] + 1);
    }
    two = one; one = row;
  }
  return one[b.length];
}

/** How like the name is, 0 to 1: a slip or so in the spelling, or a part of the name in whole words. 0: not like it. */
function like(typed, c) {
  const a = squash(plain(typed)), b = squash(plain(c.title)), long = Math.max(a.length, b.length), n = a && b ? slips(a, b) : long;
  if (long > 3 && n <= (long < 10 ? 1 : Math.floor(long / 5))) return 1 - n / long;
  if (a.length > 3 && c.fame >= 0.5 && (' ' + plain(c.title) + ' ').includes(' ' + plain(typed) + ' ')) return PART;
  return c.aka && c.fame >= 0.8 ? AKA : 0;
}

/** The right way to write the same name, or '': only apostrophes, capitals, spaces and the like differ. */
export function fix(typed, all) {
  const same = all.filter(c => squash(typed) && squash(c.title) === squash(typed)).sort((a, b) => b.fame - a.fame);
  if (!same.length || same.some(c => even(c.title) === even(typed))) return '';
  const best = same.find(c => !shouts(c.title));
  return best ? best.title : '';
}

/** Up to three it may have been, the likeliest first: near in spelling, then well known, then on a service here. */
export function near(typed, all) {
  const seen = new Set([plain(typed)]);
  return all.map(c => ({ c, how: like(typed, c) })).filter(x => x.how).map(x => ({ ...x, score: x.how + x.c.fame * FAME + (x.c.service ? HERE : 0) }))
    .filter(x => x.score >= LEAST).sort((a, b) => b.score - a.score)
    .filter(({ c }) => !seen.has(plain(c.title)) && seen.add(plain(c.title))).slice(0, MOST).map(({ c }) => ({ title: c.title, service: c.service }));
}

/** Shows of the very name there are, but one a slip away is far better known, and here: that may be the one meant. */
export function better(typed, all) {
  const own = Math.max(0, ...all.filter(c => plain(c.title) === plain(typed)).map(c => c.fame));
  return near(typed, all.filter(c => c.service && c.fame >= own + 0.25 && like(typed, c) > PART));
}

/** What the sources gave, as candidates. TVmaze's only answer to a few words, and unlike them, is one it knows by another name. */
export const ofTvmaze = (typed, found) => (found || []).map(x => ({ title: x.show.name, service: (x.show.webChannel || x.show.status !== 'Ended') && SERVICES[(x.show.webChannel || x.show.network || {}).name] || '', fame: (x.show.weight || 0) / 100,
  aka: found.length === 1 && x.score >= 0.5 && plain(typed).includes(' ') }));
export const ofTmdb = found => (found || []).filter(r => r.media_type === 'tv' || r.media_type === 'movie').map(r => ({ title: r.name || r.title || '', service: '', fame: Math.min(1, Math.log10((r.vote_count || 0) + 1) / 3.5) }));
/** The recent ones kept for "Shows you might like". */
export const ofKept = kept => Object.values((kept && kept.days) || {}).flatMap(d => d.shows).concat((kept && kept.movies && kept.movies.shows) || []).map(s => ({ title: s.title, service: s.service, fame: 0.8 }));
