/*
 * One line, typed or spoken, into a show: "The Pitt, HBO, January 7" or "add the pitt on hbo january seventh".
 * The parts come in any order: the date and the service are taken off the end, then off the front, and what is left is the
 * title. A date may be written any common way: 1/17, 17jan, 17jan2027, 1/17/'27, 17-Jan-2027, January 17th, 2027-01-17. With no
 * year it is the next one to come. With no date at all the show is out now; a doubt about the date (TBA, Spring?, a lone ?) has it wait
 * for news. The page shows how it was read before it is saved. No page here, so check.js can try it.
 */
var Shows = (function () {
  const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
  const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const ONES = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth',
    'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth', 'seventeenth', 'eighteenth', 'nineteenth', 'twentieth',
    'twenty[- ]first', 'twenty[- ]second', 'twenty[- ]third', 'twenty[- ]fourth', 'twenty[- ]fifth', 'twenty[- ]sixth',
    'twenty[- ]seventh', 'twenty[- ]eighth', 'twenty[- ]ninth', 'thirtieth', 'thirty[- ]first'];
  /** What is said, and what is shown. The longer of two that end alike comes first. */
  const SERVICES = [['hbo max', 'HBO'], ['hbo', 'HBO'], ['pbs masterpiece', 'PBS'], ['pbs', 'PBS'], ['hulu', 'Hulu'], ['netflix', 'Netflix'],
    ['amazon prime video', 'Prime'], ['amazon prime', 'Prime'], ['prime video', 'Prime'], ['prime', 'Prime'], ['amazon', 'Prime'],
    ['apple tv ?(?:\\+|plus)', 'Apple'], ['apple tv', 'Apple'], ['apple', 'Apple'], ['disney ?(?:\\+|plus)', 'Disney+'], ['disney', 'Disney+'],
    ['paramount ?(?:\\+|plus)', 'Paramount+'], ['paramount', 'Paramount+'], ['peacock', 'Peacock'], ['brit ?box', 'BritBox'],
    ['acorn(?: tv)?', 'Acorn'], ['amc ?(?:\\+|plus)', 'AMC+'], ['amc', 'AMC'], ['mgm ?(?:\\+|plus)', 'MGM+'], ['showtime', 'Showtime'],
    ['starz', 'Starz'], ['youtube(?: tv)?', 'YouTube'], ['hallmark', 'Hallmark'], ['nbc', 'NBC'], ['cbs', 'CBS'], ['abc', 'ABC'],
    ['fox', 'Fox'], ['fx', 'FX'], ['bbc(?: america)?', 'BBC'], ['tubi', 'Tubi'], ['roku', 'Roku']];

  const pad = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const day = s => { const p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2], 12); };
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const M = '(' + MONTHS.map(m => m === 'may' ? 'may' : m.slice(0, 3) + (m === 'september' ? 't?' : '') + '(?:' + m.slice(3) + ')?').join('|') + ')\\.?';
  const end = body => new RegExp('(?:^|[\\s,])' + body + '\\??$', 'i');
  const month = w => MONTHS.findIndex(m => m.slice(0, 3) === w.slice(0, 3).toLowerCase()) + 1;
  const number = w => parseInt(w, 10) || ONES.findIndex(o => new RegExp('^' + o + '$', 'i').test(w)) + 1;

  /** A real day, or null. With no year said: the next time that day comes, today at the soonest. */
  function made(today, m, d, y) {
    const now = day(today).getFullYear();
    const at = year => { const t = new Date(year, m - 1, d, 12); return t.getMonth() === m - 1 && t.getDate() === d ? t : null; };
    if (y) { const year = y < 100 ? 2000 + y : y; return year < now - 20 || year > now + 15 ? null : at(year); }   // "11.22.63" is a title
    for (let year = now; year < now + 9; year++) { const t = at(year); if (t && t >= day(today)) return t; }
    return null;
  }

  // The ways a date is written. y: a year that can't be anything else. b: two bare digits after a space, a year only if it is near.
  const DAY = '(?<d>(?:the )?(?:\\d{1,2}(?:st|nd|rd|th)?|' + ONES.slice().reverse().join('|') + '))', MON = '(?<m>' + M.slice(1, -4) + ')\\.?';
  const YEAR = '(?:(?:, ?| |[-/.])?(?<y>20\\d\\d|[\'\u2019]\\d\\d)|[-/.](?<z>\\d\\d)| (?<b>\\d\\d))';
  const NUMBERS = '(?<a>\\d{1,2})(?<s>[-/.])(?<c>\\d{1,2})\\k<s>(?<y>20\\d\\d|[\'\u2019]?\\d\\d)';
  const WRITTEN = [
    '(?<y>20\\d\\d)(?<s>[-/.]?)(?<a>\\d\\d)\\k<s>(?<c>\\d\\d)', '(?<y>20\\d\\d)(?<s>[-/.])(?<a>\\d{1,2})\\k<s>(?<c>\\d{1,2})',
    NUMBERS,
    DAY + '(?: of |[- /.])?' + MON + '(?:' + YEAR + '|(?<t>\\d\\d))',
    MON + '[- /.]?' + DAY + YEAR + '?',
    DAY + '(?: of |[- /.])?' + MON];
  const digits = v => v ? parseInt(v.replace(/\D/g, ''), 10) : 0;
  function written(today, g) {
    let y = digits(g.y || g.z || g.t);
    if (g.b) { y = digits(g.b); const now = day(today).getFullYear() % 100; if (y < now || y > now + 5) return null; }
    if (g.m) return made(today, month(g.m), number(g.d.replace(/^the /i, '')), y);
    return +g.a > 12 && y ? made(today, +g.c, +g.a, y) : made(today, +g.a, +g.c, y);   // 17/1/2027 can only be January
  }
  const WEEKDAY = '(?:' + DAYS.map(d => d.slice(0, 3) + '(?:' + d.slice(3) + (d === 'tuesday' ? '|s' : d === 'thursday' ? '|rs?|r' : '') + ')?').join('|') + ')';
  const isDay = (said, d) => DAYS[d.getDay()].slice(0, 3) === said.slice(0, 3).toLowerCase();

  const relative = (t, a) => { const d = day(t); if (/tomorrow/i.test(a[1])) d.setDate(d.getDate() + 1); return d; };
  const weekday = (t, a) => {
    const d = day(t), ahead = (DAYS.indexOf(a[1].toLowerCase()) - d.getDay() + 7) % 7;
    d.setDate(d.getDate() + (ahead || 7)); return d;
  };
  const read = (t, a) => written(t, a.groups);
  const DATES = WRITTEN.concat('(?<a>\\d{1,2})[-/](?<c>\\d{1,2})').map(w => [end(w), read])
    .concat([[end('(today|tonight|tomorrow)'), relative], [end('(?:on|this|next) (' + DAYS.join('|') + ')'), weekday]]);
  const SEASON = /(?:^|[\s,])(?:in the |in |this |next )?((?:early |late |mid-?)?(?:spring|summer|fall|autumn|winter)(?: 20\d\d)?\??)$/i;
  const LOOSE = new RegExp('(?:^|[\\s,])(?:in (?:early |late |mid-?)?(' + M + '(?: 20\\d\\d)?)|in (20\\d\\d)|(' + M + ' 20\\d\\d))(\\??)$', 'i');
  /** No date, but a word that says so: it waits. The first are only that; the others are kept as the note. */
  const DOUBT = /(?:^|[\s,])(?:to be (?:announced|determined)|tba|tbd|no date(?: yet)?|(?:still )?waiting(?: for (?:news|a date))?|(?:date )?(?:unknown|unsure|not sure)|don['\u2019]?t know(?: when)?|(?:date|when|not sure when)\?|\?+)\??$/i;
  const VAGUE = new RegExp('(?:[\\s,](next season|coming soon)|, ?((?:(?:early|late|mid)[- ])?(?:' + M + '|20\\d\\d))|[\\s,]((?:(?:early|late|mid)[- ])?(?:' + M + '|20\\d\\d)(?=\\?)|(?:early|late|mid)[- ](?:' + M + '|20\\d\\d)))(\\??)$', 'i');
  const NOT_SEASON = /(?:^|\s)(?:last|that|the|a|of|silent|endless|indian|we)$/i;

  // The same at the front of the line. What could as well begin a title ("Today", "Spring", "9/11") needs a comma after it.
  const LEAD = '^(?:(?:out|premieres?|premiering|returns?|returning|starts?|starting|coming|airs?|airing|streaming) )?(?:on )?';
  const GAP = '(?=[\\s,:;]|$)', COMMA = '(?= ?[,:;])';
  const front = (body, after) => new RegExp(LEAD + body + after, 'i');
  const SAID = '(?:(?<w>' + WEEKDAY + ')\\.?,? )?';
  const FRONT_DATES = WRITTEN.map(w => [front(SAID + w, GAP), read])
    .concat([[front(SAID + '(?!9/11)(?<a>\\d{1,2})/(?<c>\\d{1,2})', GAP), read], [front(SAID + '(?<a>\\d{1,2})[-/](?<c>\\d{1,2})', COMMA), read],
      [front('(today|tonight|tomorrow)', COMMA), relative], [front('(?:(?:this|next) )?(' + DAYS.join('|') + ')', COMMA), weekday]]);
  const FRONT_NOTE = [
    /^(?:in the |in |this |next )?((?:early |late |mid-?)?(?:spring|summer|fall|autumn|winter)(?: 20\d\d\??(?=[\s,:;])|\??(?= ?[,:;])))/i,
    new RegExp('^(?:in )?((?:' + M + ' )?20\\d\\d\\??|' + M + '\\??)' + COMMA, 'i'),
    new RegExp('^(?:in )?(' + M + ' 20\\d\\d\\??)' + GAP, 'i')];
  /** Titles that begin with a service's name. */
  const NOT_SERVICE = /^(?:apple (?:cider|tree|pie|never)|prime (?:suspect|target|minister|time|crime)|amazon (?:river|rainforest)|fox (?:hollow|hunt|and)|\w+ (?:world |nightly |evening |morning )?news|pbs newshour|cbs (?:sunday|saturday|mornings))/i;

  function parse(text, today) {
    let s = String(text || '').replace(/[\u2018\u2019]/g, '\u2019').replace(/\s+/g, ' ').trim().replace(/^(?:please )?add /i, '').replace(/ to (?:our|the) (?:shows|list)\.?$/i, '');
    const out = { title: '', service: '', when: '', note: '', out: false };
    s = s.replace(/[\s,]*(https:\/\/\S+)/i, (all, url) => { out.link = url.replace(/[,.;]+$/, ''); return url === out.link ? '' : ','; }).trim();   // the show's own page, pasted in
    let dated = false, served = false, last = '';
    const cut = m => s.slice(0, m.index);
    for (let again = true; again;) {
      again = false;
      const tail = s.match(/[\s,.;]+$/);
      if (tail) {
        if ((tail[0].match(/,/g) || []).length > 1) served = true;   // "Hello, Dolly, , May 3": no service, said so
        s = cut(tail);
      }
      if (!dated) {
        for (const [re, make] of DATES) {
          const m = s.match(re), d = m && cut(m).trim() && make(today, m);
          if (d) {
            out.when = iso(d); s = cut(m); dated = again = true; last = 'date';
            const w = s.match(new RegExp('[\\s,](' + WEEKDAY + ')[.,]?$', 'i'));   // "Sunday, January 17"
            if (w && isDay(w[1], d) && cut(w).trim()) s = cut(w);
            break;
          }
        }
        if (again) continue;
        let m = s.match(/(?:^|[\s,])(?:out|available|streaming|on) now$/i) || s.match(/, ?now$/i);
        if (m && cut(m).trim()) { out.out = true; s = cut(m); dated = again = true; last = 'date'; continue; }
        m = s.match(DOUBT);
        if (m && cut(m).trim() && !(/[a-z]$/i.test(m[0]) && NOT_SEASON.test(cut(m).trim()))) { s = cut(m); dated = again = true; last = 'date'; continue; }
        m = s.match(VAGUE);
        if (m && cut(m).trim()) { out.note = cap((m[1] || m[2] || m[4]).toLowerCase()) + m[m.length - 1]; s = cut(m); dated = again = true; last = 'date'; continue; }
        m = s.match(SEASON);
        if (m && cut(m).trim() && !NOT_SEASON.test(cut(m).trim())) { out.note = cap(m[1].toLowerCase()); s = cut(m); dated = again = true; last = 'date'; continue; }
        m = s.match(LOOSE);
        if (m && cut(m).trim()) { out.note = cap((m[1] || m[3] || m[4]).toLowerCase()) + m[m.length - 1]; s = cut(m); dated = again = true; last = 'date'; continue; }
      }
      if (!served) {
        for (const [said, name] of SERVICES) {
          const m = s.match(end('(?:on )?' + said));
          if (m && cut(m).replace(/[\s,]/g, '')) { out.service = name; s = cut(m); served = again = true; last = 'service'; break; }
        }
        if (again) continue;
      }
      if (last) {
        const m = s.match(last === 'date' ? /[\s,](?:premieres?|premiering|returns?|returning|starts?|starting|begins?|beginning|coming|comes|airs?|airing|streaming|on|in|at)$/i
          : /[\s,](?:streaming|airing|on|at)$/i);
        if (m) { s = cut(m); again = true; }
      }
    }
    // Then the front, for what the end didn't have. Something must be left for the title.
    const rest = m => s.slice(m[0].length).replace(/^[\s,.;:\u2013-]+/, '');
    for (let again = true; again;) {
      again = false;
      if (!dated) {
        for (const [re, make] of FRONT_DATES) {
          const m = s.match(re), d = m && rest(m) && make(today, m), w = m && m.groups && m.groups.w;
          if (d && (!w || isDay(w, d))) { out.when = iso(d); s = rest(m); dated = again = true; break; }
        }
        if (again) continue;
        let m = s.match(/^(?:out|available|streaming|on) now(?= ?[,:;])/i);
        if (m && rest(m)) { out.out = true; s = rest(m); dated = again = true; continue; }
        m = s.match(/^(?:to be announced|tba|tbd|no date(?: yet)?|waiting)(?= ?[,:;])/i);
        if (m && rest(m)) { s = rest(m); dated = again = true; continue; }
        for (const re of FRONT_NOTE) {
          m = s.match(re);
          if (m && rest(m)) { out.note = cap(m[1].toLowerCase()); s = rest(m); dated = again = true; break; }
        }
        if (again) continue;
      }
      if (!served && !NOT_SERVICE.test(s)) {
        for (const [said, name] of SERVICES) {
          const m = s.match(front(said + '(?:\u2019s)?', GAP));
          if (m && rest(m)) { out.service = name; s = rest(m); served = again = true; break; }
        }
      }
    }
    // A service that isn't on the list, between commas.
    if (!served) {
      const m = s.match(/^(.+), ?((?!and |or |but |the |a )[^,]{2,24})$/i);
      if (m && m[2].split(' ').length <= 3) { s = m[1]; out.service = cap(m[2]); }
    }
    s = s.trim();
    // Spoken words often come without capitals.
    if (s && s === s.toLowerCase()) s = s.split(' ').map((w, i) => i && /^(?:a|an|the|of|in|on|and|or|to|at|for)$/.test(w) ? w : cap(w)).join(' ');
    out.title = s.slice(0, 120);
    if (!dated) out.out = true;   // nothing said about when: it is there to watch
    return out;
  }

  /** How a date is shown, everywhere: 17Jan27. */
  const short = s => { const d = day(s); return pad(d.getDate()) + cap(MONTHS[d.getMonth()].slice(0, 3)) + pad(d.getFullYear() % 100); };
  /** The show as a line that parse reads the same way again: what Edit starts from. */
  function line(w) {
    const at = w.when ? short(w.when) : w.out ? 'out now' : w.note || 'TBA';
    const plain = !w.service && (/,/.test(w.title) || !!parse(w.title, '2000-01-01').service);
    return w.title + (w.service ? ', ' + w.service : plain ? ', ,' : '') + (at ? (plain ? ' ' : ', ') + at : '');
  }
  /** Where to watch it: {url, own}. own: its own page; without one a search for it, or the service's front door, where a search can't be linked to. */
  const FIND = { Netflix: 'https://www.netflix.com/search?q=', Prime: 'https://www.primevideo.com/search?phrase=', Apple: 'https://tv.apple.com/us/search?term=', PBS: 'https://www.pbs.org/search/?q=',
    YouTube: 'https://www.youtube.com/results?search_query=' };
  /** A search at YouTube, kept as a movie's link with its year in it: which video it is, nobody lists. */
  const tube = words => FIND.YouTube + encodeURIComponent(words);
  const DOOR = { HBO: 'https://play.hbomax.com/', Hulu: 'https://www.hulu.com/', 'Disney+': 'https://www.disneyplus.com/', Peacock: 'https://www.peacocktv.com/', 'Paramount+': 'https://www.paramountplus.com/',
    BritBox: 'https://www.britbox.com/', Acorn: 'https://acorn.tv/', 'AMC+': 'https://www.amcplus.com/', Tubi: 'https://tubitv.com/' };
  function watch(w) {
    if (w.link) return { url: w.link, say: w.link.startsWith(FIND.YouTube) ? 'Find on YouTube' : w.service ? 'Watch on ' + w.service : 'Watch' };
    if (FIND[w.service]) return { url: FIND[w.service] + encodeURIComponent(w.title), say: 'Find on ' + w.service };
    return DOOR[w.service] ? { url: DOOR[w.service], say: 'Open ' + w.service } : null;
  }
  /** now, soon or waiting. */
  const place = (w, today) => w.when ? (w.when <= today ? 'now' : 'soon') : w.out ? 'now' : 'waiting';
  const byTitle = (a, b) => a.title.replace(/^the /i, '').localeCompare(b.title.replace(/^the /i, ''));
  function sorted(list, today) {
    const g = { now: [], soon: [], waiting: [] };
    list.forEach(w => g[place(w, today)].push(w));
    g.now.sort((a, b) => (b.when || '').localeCompare(a.when || '') || byTitle(a, b));   // the newest first
    g.soon.sort((a, b) => a.when.localeCompare(b.when) || byTitle(a, b));
    g.waiting.sort(byTitle);
    return g;
  }
  return { parse, line, place, sorted, iso, day, short, watch, tube };
})();
