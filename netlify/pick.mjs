/**
 * "Shows you might like": which of the last twelve months' premieres are nearest the household's own list. Plain rules, no
 * network, so check.js can try them. A show here is what `slim` keeps of a TVmaze episode.
 */
/**
 * Where they can watch: the apps on their Google TV (Dad's pick, 26 Dec 2026), by TVmaze's names for them, and what the list calls
 * each. The channels are YouTube TV's. Anything elsewhere is left out. After a change here, raise RULES in functions/might.mjs.
 */
export const SERVICES = { 'PBS': 'PBS', 'PBS Passport': 'PBS', 'PBS Masterpiece': 'PBS', 'HBO': 'HBO', 'HBO Max': 'HBO', 'Apple TV': 'Apple', 'Apple TV+': 'Apple',
  'Hulu': 'Hulu', 'FX on Hulu': 'Hulu', 'FX': 'Hulu', 'Prime Video': 'Prime', 'Netflix': 'Netflix', 'Disney+': 'Disney+', 'Tubi': 'Tubi',
  'NBC': 'NBC', 'CBS': 'CBS', 'ABC': 'ABC', 'FOX': 'Fox', 'AMC': 'AMC' };
/** Kinds nothing on the list is like. One that comes onto the list is let in. */
const NOT = ['Fantasy', 'Supernatural', 'Science-Fiction', 'Horror', 'Children', 'Anime', 'War', 'Western', 'Adult', 'Animation'];
const LEAST = 6.5, KNOWN = 90, MOST = 15, EACH = 5, DOWN = 1, HELD = 0.5, TASTE = 0.6, RARE = 0.15, FIT = 3, LATE = 4;   // LATE: a season to start a series at is an earlier one. HELD: how much of what they like of a kind is left, however many thumbs down

/** Where what was looked up for the suggestions is kept. */
export const KEPT = 'might/kept5';

export const plain = t => String(t || '').toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/^the /, '');

/** A season's first episode as kept, or null: not a premiere, not drama or comedy, not on a service here. */
export function slim(e) {
  const s = e.show || (e._embedded && e._embedded.show);
  if (!s || e.number !== 1 || s.type !== 'Scripted') return null;
  const at = s.webChannel || s.network || {}, service = SERVICES[at.name], abroad = at.country && at.country.code !== 'US' && !s.webChannel;
  if (!service || abroad) return null;
  if (!s.language && service !== 'PBS') return null;
  const about = String(s.summary || '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, '’').replace(/\s+/g, ' ').trim();
  return { id: s.id, title: s.name, service, season: e.season, since: e.airdate, genres: s.genres || [], rating: (s.rating && s.rating.average) || 0, known: s.weight || 0, about: short(about), ...(s.language && s.language !== 'English' && { lang: s.language }) };
}
/** Whole sentences up to about 260 letters. */
export function short(t) {
  if (t.length <= 260) return t;
  const cut = t.slice(0, 260), end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
  return end > 80 ? cut.slice(0, end + 1) : cut.slice(0, cut.lastIndexOf(' ')) + '…';
}

/** {@code fresh}: slim ones. {@code list}: the household's shows. {@code kinds}: genres by plain(title). {@code no}: ids turned down.
 * {@code seen}: those they have watched, {id, title, service, genres, up}: a thumb up counts as a show on the list, one down against its kinds.
 * {@code taste}: what a service's own record says (taste.mjs), or null: its shows count for their kinds, all together as much as TASTE of what
 * the list and the thumbs say, and what was watched there isn't suggested, but for a season
 * past the last one they saw ({@code upto}). {@code voices}: by id, whether one not in English ({@code lang}) can be heard in it: only 'dub' is let in,
 * for they rarely watch with subtitles alone (Wayne, 29 Dec 2026); {@code trying} lets in those not asked about yet, to see which are worth asking. A movie comes from movies.mjs, a series from slim. */
export function pick(fresh, list, kinds, no, seen = [], taste = null, voices = {}, trying = false) {
  const like = {}, less = {}, on = {}, have = new Set(list.concat(seen).map(w => plain(w.title))), before = new Set(taste ? taste.watched : []), upto = (taste && taste.upto) || {}, ups = seen.filter(s => s.up);
  const told = list.map(w => kinds[plain(w.title)]).concat(ups.map(s => s.genres)).filter(k => k && k.length);
  const share = taste && taste.likes.length ? (told.length ? TASTE / (1 + TASTE) : 1) : 0;
  for (const k of told) for (const g of k) like[g] = (like[g] || 0) + (1 - share) / told.length;
  for (const s of seen) if (!s.up) for (const g of s.genres) less[g] = (less[g] || 0) + DOWN / Math.max(1, told.length);
  const own = { ...like };   // only the list and the thumbs given here let in a kind that is in NOT
  if (share) {
    const all = taste.likes.reduce((n, l) => n + Math.abs(l.weight), 0);
    for (const l of taste.likes) for (const g of l.genres) like[g] = (like[g] || 0) + share * l.weight / all;
  }
  for (const g in less) {
    const was = like[g] || 0;
    own[g] = (own[g] || 0) - less[g];
    like[g] = Math.max(was - less[g], was > 0 ? was * HELD : -Infinity);   // most of what they like is drama: without this, some twenty thumbs down on dramas left nothing (Wayne, 29 Dec 2026)
  }
  const all = list.concat(ups);
  for (const w of all) if (w.service) on[w.service] = (on[w.service] || 0) + 1 / all.length;
  const best = new Map();
  for (const s of fresh) {
    const name = plain(s.title), how = s.lang ? (voices[s.id] || {}).how : 'dub';
    if (how !== 'dub' && !(trying && how === undefined)) continue;
    if (before.has(name) && !(!s.movie && upto[name] && s.season > upto[name])) continue;
    if (!s.movie && s.season >= LATE && !before.has(name)) continue;   // they never watched it, as far as is known
    if (have.has(name) || no.includes(s.id) || s.rating < LEAST || s.known < KNOWN || !s.genres.length) continue;
    if (s.genres.some(g => NOT.includes(g) && !(own[g] > 0))) continue;
    const fit = s.genres.reduce((n, g) => n + (like[g] || 0) - Math.max(0, RARE - Math.max(0, like[g] || 0)), 0);   // a kind they have little or none of counts against it
    if (fit <= 0.2) continue;   // close matches only, however few (Wayne, 27 Dec 2026)
    const score = s.rating + FIT * Math.min(1.5, fit) + Math.min(0.8, 3 * (on[s.service] || 0)) - 0.08 * Math.min(8, s.season - 1);
    const was = best.get(s.id);
    if (!was || was.since < s.since) best.set(s.id, { ...s, score });
  }
  const count = {};
  return [...best.values()].sort((a, b) => b.score - a.score || a.id - b.id)
    .filter(s => (count[s.service] = (count[s.service] || 0) + 1) <= EACH).slice(0, MOST);
}
