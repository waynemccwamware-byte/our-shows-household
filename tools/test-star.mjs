// Made-up answers in the shape TVmaze and TMDB give them.
import { may } from '../netlify/star.mjs';
let bad = 0, n = 0;
const is = (what, got, want) => { n++; if (JSON.stringify(got) !== JSON.stringify(want)) { bad++; console.log('MISS', what, '->', JSON.stringify(got), 'not', JSON.stringify(want)); } };
const maze = (name, premiered, weight, net, status = 'Running') => ({ show: { name, premiered, weight, status, webChannel: net ? { name: net } : null } });
const tv = (name, first_air_date, vote_count) => ({ media_type: 'tv', name, first_air_date, vote_count }), film = (title, release_date, vote_count) => ({ media_type: 'movie', title, release_date, vote_count });
const T = '2027-01-02', say = (...a) => may(...a, T).map(s => [s.title, s.kind, s.year, s.service, s.when].join('|'));
is('one show from both is one', say('harbor lights', [maze('Harbor Lights', '2025-03-01', 80, 'Netflix')], [tv('Harbor Lights', '2025-03-01', 300)]), ['Harbor Lights|Series|2025|Netflix|']);
is('a movie of that name is another', say('Harbor Lights', [maze('Harbor Lights', '2025-03-01', 80, 'Netflix')], [film('Harbor Lights', '2019-05-05', 40)]), ['Harbor Lights|Series|2025|Netflix|', 'Harbor Lights|Movie|2019||']);
is('an old one of that name is another', say('Harbor Lights', [maze('Harbor Lights', '2025-03-01', 80, 'Netflix')], [tv('Harbor Lights', '1999-01-01', 5)]).length, 2);
is('the very name before a famous part of one', say('Harbor', [], [film('Pearl Harbor', '2001-05-25', 9000), tv('Harbor', '2020-01-01', 10)])[0], 'Harbor|Series|2020||');
is('The doesn’t count', say('quiet harbor', [maze('The Quiet Harbor', '2027-03-07', 50, 'PBS')], [])[0], 'The Quiet Harbor|Series|2027|PBS|2027-03-07');
is('heard as two words', say('sea board', [], [tv('Seaboard', '2024-01-01', 3)]), ['Seaboard|Series|2024||']);
is('a person, and nothing like it', say('Emma', [maze('Zebra', '2001-01-01', 10)], [{ media_type: 'person', name: 'Emma' }]), []);
is('four at most', say('Emma', [], Array.from({ length: 9 }, (_, i) => film('Emma', (1990 + i) + '-01-01', i))).length, 4);
is('no answers', say('Emma', null, null), []);
console.log(n - bad + ' of ' + n); process.exit(bad ? 1 : 0);
