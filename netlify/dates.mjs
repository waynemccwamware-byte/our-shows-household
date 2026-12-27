import { plain, SERVICES } from './pick.mjs';

/**
 * "Confirm dates": what TVmaze says of one show on the list. Plain rules, no network, so tools/test-dates.mjs can try them.
 * TVmaze dates a show where it is made: Astrid by France 2, Bookish by the UK's U. Those are not the dates here, so only a show
 * on the service the list names, in the US or everywhere, can confirm or move a date. For the rest the answer is "unknown".
 */
const NEAR = 60;   // days: a season that began this lately is the one the list means
const bare = t => plain(t).replace(/ (?:us|(?:19|20)\d\d)$/, '');
const add = (day, n) => new Date(Date.parse(day + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const apart = (a, b) => Math.abs(Date.parse(a) - Date.parse(b));

/** The right one of a search's shows, or null; {@code sure}: on the list's own service. */
export function match(w, found) {
  const here = found.map(x => x.show).filter(s => bare(s.name) === bare(w.title)).map(s => {
    const at = s.webChannel || s.network || {}, abroad = !!at.country && at.country.code !== 'US';
    return { s, abroad, on: [at.name, SERVICES[at.name]] };
  });
  const ours = here.filter(c => !c.abroad);
  const best = ours.find(c => w.service ? c.on.includes(w.service) : c.s.language === 'English' && c.on[1]);
  if (best) return { show: best.s, sure: true };
  const other = ours.find(c => c.s.language === 'English');
  return other ? { show: other.s, sure: false } : null;
}

/** {@code show}: with its seasons and next episode embedded. Gives {is: 'same' | 'change' | 'unknown', when}. */
export function judge(w, show, sure, today) {
  const more = show._embedded || {}, next = more.nextepisode;
  const starts = [...new Set([...(more.seasons || []).map(s => s.premiereDate), next && next.number === 1 && next.airdate, show.premiered].filter(Boolean))].sort();
  const out = w.when ? w.when <= today : w.out;
  if (out && starts.some(d => d <= today)) return { is: 'same' };   // out, and so it is; a later season is for "Wait for the next season"
  if (!sure) return { is: 'unknown' };
  const near = starts.filter(d => d >= add(today, -NEAR));
  if (!near.length) return { is: 'unknown' };
  const when = w.when ? near.reduce((a, b) => apart(b, w.when) < apart(a, w.when) ? b : a) : near.find(d => d >= today) || near[near.length - 1];
  return when === w.when ? { is: 'same' } : { is: 'change', when };
}
