// Shapes and dates as TVmaze gave them on 26-Dec-2026, cut down to what is read.
import { judge, match } from '../netlify/dates.mjs';
import { link } from '../netlify/links.mjs';
const T = '2026-12-26', US = { code: 'US' }, web = (name, country = null) => ({ webChannel: { name, country }, network: null }), net = (name, code) => ({ network: { name, country: { code } }, webChannel: null });
const S = {
  pitt: { name: 'The Pitt', language: 'English', premiered: '2025-01-09', ...web('HBO Max'), _embedded: { nextepisode: { number: 1, airdate: '2027-01-07' }, seasons: [{ premiereDate: '2025-01-09' }, { premiereDate: '2026-01-08' }, { premiereDate: '2027-01-07' }] } },
  land: { name: 'The Land', language: 'English', premiered: '2027-02-15', ...web('Hulu', US), _embedded: { nextepisode: { number: 1, airdate: '2027-02-15' } } },
  prod: { name: 'Prodigies', language: null, premiered: '2027-02-10', ...web('Apple TV'), _embedded: { nextepisode: { number: 1, airdate: '2027-02-10' } } },
  astrid: { name: 'Astrid et Raphaëlle', language: 'French', premiered: '2019-04-12', ...net('France 2', 'FR'), _embedded: { nextepisode: { number: 7, airdate: '2027-01-01' } } },
  book: { name: 'Bookish', language: 'English', premiered: '2025-07-16', ...web('U', { code: 'GB' }) },
  roadUK: { name: 'Antiques Roadshow', language: 'English', premiered: '1979-02-18', ...net('BBC One', 'GB'), _embedded: { nextepisode: { number: 12, airdate: '2026-12-27' } } },
  roadUS: { name: 'Antiques Roadshow (US)', language: 'English', premiered: '1997-01-09', ...net('PBS', 'US'), _embedded: { seasons: [{ premiereDate: '2026-01-05' }, { premiereDate: '2027-01-11' }] } },
  sisters: { name: 'Sisters in Arms', language: 'Chinese', premiered: '2025-03-27', ...web('Tencent QQ', { code: 'CN' }) },
  rival: { name: 'Heated Rivalry', language: 'English', premiered: '2025-11-28', ...net('Crave', 'CA') },
  ever: { name: 'Everwood', language: 'English', premiered: '2002-09-16', ...net('The WB', 'US') },
  point: { name: 'Sterling Point', language: 'English', premiered: '2026-08-05', ...web('Prime Video'), _embedded: { seasons: [{ premiereDate: '2026-08-05' }, { premiereDate: '2027-08-04' }] } },
};
let bad = 0, n = 0;
const go = (w, shows, is, when) => {
  n++;
  w = { title: '', service: '', when: '', note: '', out: false, ...w };
  const hit = match(w, shows.map(show => ({ show }))), r = hit ? judge(w, hit.show, hit.sure, T) : { is: 'unknown' };
  if (r.is !== is || r.when !== when) { bad++; console.log('MISS', w.title, w.when || w.note, '->', r, 'not', is, when || ''); }
};
go({ title: 'The Pitt', service: 'HBO', when: '2027-01-07' }, [S.pitt], 'same');
go({ title: 'the pitt', service: 'HBO', when: '2027-01-14' }, [S.pitt], 'change', '2027-01-07');
go({ title: 'The Pitt', service: 'HBO', note: 'Next season' }, [S.pitt], 'change', '2027-01-07');
go({ title: 'The Pitt', when: '2027-01-14' }, [S.pitt], 'change', '2027-01-07');
go({ title: 'The Pitt', service: 'Hulu', when: '2027-01-14' }, [S.pitt], 'unknown');
go({ title: 'The Pitt', service: 'HBO', when: '2026-01-08' }, [S.pitt], 'same');   // watching the last season
go({ title: 'The Land', service: 'Hulu', when: '2027-02-15' }, [S.land], 'same');
go({ title: 'The Land', service: 'Hulu', out: true }, [S.land], 'change', '2027-02-15');   // not out after all
go({ title: 'Prodigies', service: 'Apple', note: 'Spring?' }, [S.prod], 'change', '2027-02-10');
go({ title: 'Astrid', service: 'PBS', when: '2027-01-01' }, [S.astrid], 'unknown');
go({ title: 'Bookish', service: 'PBS', when: '2027-01-17' }, [S.book], 'unknown');
go({ title: 'Antiques Roadshow', service: 'PBS', when: '2027-01-11' }, [S.roadUK, S.roadUS], 'same');
go({ title: 'Antiques Roadshow', service: 'PBS', when: '2027-01-11' }, [S.roadUK], 'unknown');
go({ title: 'Sisters in Arms', service: 'PBS', when: '2027-03-28' }, [S.sisters], 'unknown');
go({ title: 'Heated Rivalry', service: 'HBO', note: 'Spring 2027' }, [S.rival], 'unknown');
go({ title: 'Everwood', service: 'Prime', out: true }, [S.ever], 'same');
go({ title: 'Sterling Point', service: 'Prime', out: true }, [S.point], 'same');   // a dated second season does not take it off Watch now
go({ title: 'Being Heumann', service: 'Apple', out: true }, [], 'unknown');
for (const [v, on, ok] of [['https://www.netflix.com/title/81464765', , 1], ['https://tv.apple.com/us/movie/x/umc.1', 'Apple', 1], ['https://www.hbomax.com/shows/pitt-2024/e6', 'HBO', 1], ['https://www.hulu.com/series/x', 'HBO', 0],
  ['http://www.netflix.com/title/1', , 0], ['https://netflix.com.evil.example/x', , 0], ['https://evilnetflix.com/x', , 0], ['https://x@evil.example/netflix.com', , 0], ['javascript:alert(1)', , 0], ['https://www.netflix.com/', , 0], ['', , 0]]) {
  n++; if (!!link(v, on) !== !!ok) { bad++; console.log('MISS link', v, on); }
}
console.log(n, 'cases', bad, 'misses');
process.exitCode = bad ? 1 : 0;
