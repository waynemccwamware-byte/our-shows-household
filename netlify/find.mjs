import { link } from './links.mjs';
import { match } from './dates.mjs';
import { plain, SERVICES } from './pick.mjs';

/**
 * A show's own page at its service, looked up by its title when it is added. Each reader below takes what a public source said, so
 * tools/test-find.mjs can try it without the network. A title must match whole, and two different shows of one name give nothing:
 * no link is better than the wrong show, and the button then searches the service, or opens it, as before.
 */
const slug = t => String(t || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f'\u2018\u2019.]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const same = (a, b) => !!plain(a) && plain(a) === plain(b);
const only = all => { const u = [...new Set(all)]; return u.length === 1 ? u[0] : ''; };
const words = t => t.replace(/&amp;/g, '&').replace(/&#x27;|&#0?39;/g, "'").replace(/&quot;/g, '"');

/** PBS: a show's page has its title for an address; the page's own title says whether it is the one. */
export const pbsPage = title => 'https://www.pbs.org/show/' + slug(title) + '/';
export function pbs(title, html) {
  const m = /<title>([^<]*?) \| PBS/.exec(html);
  return m && same(words(m[1]), title) ? pbsPage(title) : '';
}

/** Prime Video's search page: its cards, each with a title and an id. */
export function prime(title, html) {
  const hits = html.split('"releaseYear":"').slice(1).map(card => {
    const m = /"title":"((?:[^"\\]|\\.)*)","titleID":"([A-Z0-9]{10,30})"/.exec(card);
    if (!m) return {};
    let t = m[1];
    try { t = JSON.parse('"' + t + '"'); } catch (e) { /* as it came */ }
    return { title: t.replace(/\s*[:,-]?\s+(?:the complete \w+ season|season \d+|the complete series)$/i, ''), id: m[2] };
  }).filter(h => same(h.title, title));
  const id = only(hits.map(h => h.id));
  return id ? 'https://www.primevideo.com/detail/' + id : '';
}

/** Apple TV's search page: a show's address has its title in it. */
export function apple(title, html) {
  const at = slug(title);
  return only([...html.matchAll(/https:\/\/tv\.apple\.com\/us\/(?:show|movie)\/([a-z0-9-]+)\/umc\.cmc\.[a-z0-9]+/g)].filter(m => at && m[1] === at).map(m => m[0]));
}

/** Hulu: the title for an address leads to the show's page, which names itself and gives its whole address. */
export const huluPages = title => ['series', 'movie'].map(k => 'https://www.hulu.com/' + k + '/' + slug(title));
export function hulu(title, pages) {
  return only(pages.map(html => {
    const m = /<title[^>]*>Watch ([^<]*?) Streaming Online \| Hulu/.exec(html), at = /<link rel="canonical" href="(https:\/\/www\.hulu\.com\/(?:series|movie)\/[a-z0-9-]+)"/.exec(html);
    return m && at && same(words(m[1]), title) ? at[1] : '';
  }).filter(Boolean));
}

/** Wikidata knows many shows' ids at Netflix, Hulu and HBO Max. */
const IDS = {
  Netflix: [['P1874', /^\d{5,12}$/, 'https://www.netflix.com/title/']],
  Hulu: [['P6467', /^[0-9a-f-]{36}$/, 'https://www.hulu.com/series/'], ['P6466', /^[0-9a-f-]{36}$/, 'https://www.hulu.com/movie/']],
  HBO: [['P8298', /^(?:show|movie)\/[0-9a-f-]{36}$/, 'https://www.hbomax.com/']],
};
export const inWikidata = service => !!IDS[service];
const SCREEN = /\b(?:tv|television|web|streaming|mini-?series|sitcom|film|movie|documentary|docuseries)\b/i;
const PART = /\b(?:season|episode|soundtrack|album|novel|book|musical|character|video game|franchise)\b/i;
export function wikidata(title, service, entities) {
  const shows = Object.values(entities || {}).filter(e => {
    const says = ((e.descriptions || {}).en || {}).value || '', names = [((e.labels || {}).en || {}).value, ...((e.aliases || {}).en || []).map(a => a.value)];
    return names.some(n => same(n, title)) && SCREEN.test(says) && !PART.test(says);
  });
  if (shows.length !== 1) return '';
  const found = [];
  for (const [p, shape, at] of IDS[service] || []) {
    for (const c of (shows[0].claims || {})[p] || []) {
      const v = c.rank !== 'deprecated' && c.mainsnak && c.mainsnak.datavalue && c.mainsnak.datavalue.value;
      if (typeof v === 'string' && shape.test(v)) found.push(at + v);
    }
  }
  return only(found);
}

/** TVmaze's own note of a show's site, where that is the service the list names. */
export function tvmaze(w, found) {
  const hit = match(w, found);
  return hit && hit.sure ? link(hit.show.officialSite, w.service) : '';
}

const WD = 'https://www.wikidata.org/w/api.php?format=json&action=';
/** Reads a page as text, or '' (not there, or no answer). All of one look-up's pages together have {@code ms}. */
export function reader(ms = 8000) {
  const signal = AbortSignal.timeout(ms);
  return async url => {
    try {
      const r = await fetch(url, { signal, headers: { 'User-Agent': 'OurShows/1.7 (a household list; one look-up when a show is added)' } });
      return r.ok ? await r.text() : '';
    } catch (e) { return ''; }
  };
}

/** The link, or ''. {@code get}: a {@link reader}. */
export async function find(w, get) {
  const q = encodeURIComponent(w.title), data = async url => { try { return JSON.parse(await get(url)); } catch (e) { return null; } };
  let url = '';
  if (w.service === 'PBS' && slug(w.title)) url = pbs(w.title, await get(pbsPage(w.title)));
  else if (w.service === 'Prime') url = prime(w.title, await get('https://www.primevideo.com/search?phrase=' + q));
  else if (w.service === 'Apple') url = apple(w.title, await get('https://tv.apple.com/us/search?term=' + q));
  else if (w.service === 'Hulu' && slug(w.title)) url = hulu(w.title, await Promise.all(huluPages(w.title).map(get)));
  if (!url && inWikidata(w.service)) {
    const hits = (((await data(WD + 'query&list=search&srlimit=20&srsearch=' + q)) || {}).query || {}).search || [];
    const ids = hits.map(h => h.title).filter(t => /^Q\d+$/.test(t)).join('|');
    if (ids) url = wikidata(w.title, w.service, ((await data(WD + 'wbgetentities&languages=en&props=claims%7Clabels%7Caliases%7Cdescriptions&ids=' + encodeURIComponent(ids))) || {}).entities);
  }
  if (!url && Object.values(SERVICES).includes(w.service)) url = tvmaze(w, (await data('https://api.tvmaze.com/search/shows?q=' + q)) || []);
  return link(url, w.service);
}
