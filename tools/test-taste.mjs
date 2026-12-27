// Made-up shows: how a service's own record leans the suggestions.
import { pick } from '../netlify/pick.mjs';
import { clean, together } from '../netlify/taste.mjs';
let bad = 0, n = 0;
const is = (what, got, want) => { n++; if (JSON.stringify(got) !== JSON.stringify(want)) { bad++; console.log('MISS', what, '->', JSON.stringify(got), 'not', JSON.stringify(want)); } };
const show = (id, title, genres, rating = 7.5) => ({ id, title, service: ['PBS', 'Hulu', 'Apple', 'HBO'][id % 4], season: 1, since: '2026-12-01', genres, rating, known: 95, about: '' });
const fresh = [show(1, 'Clues', ['Drama', 'Crime']), show(2, 'Hearts', ['Drama', 'Romance']), show(3, 'Ghosts', ['Drama', 'Horror'])];
const list = [{ title: 'A', service: 'PBS' }, { title: 'B', service: 'PBS' }], kinds = { a: ['Drama', 'Crime'], b: ['Drama', 'Crime'] };
const names = (taste, seen = [], no = []) => pick(fresh, list, kinds, no, seen, taste).map(s => s.title);
const love = clean({ likes: [{ title: 'L', weight: 1, genres: ['Drama', 'Romance'] }, { title: 'M', weight: 1.5, genres: ['Drama', 'Romance'] }], watched: ['The Clues!'] });
is('as before without one', names(null), ['Clues', 'Hearts']);
is('what was watched is left out', names(love), ['Hearts']);
is('the list counts for more', names({ ...love, watched: [] }), ['Clues', 'Hearts']);
is('its kinds count', pick(fresh, list, kinds, [], [], { ...love, watched: [] }).find(s => s.id === 2).score > pick(fresh, list, kinds, []).find(s => s.id === 2).score, true);
is('turned down stays so', names({ ...love, watched: [] }, [], [2]), ['Clues']);
is('a dislike lets nothing in', names(clean({ likes: [{ title: 'G', weight: -1, genres: ['Horror'] }], watched: [] })).includes('Ghosts'), false);
is('nor a like there', names(clean({ likes: [{ title: 'G', weight: 1, genres: ['Drama', 'Horror'] }], watched: [] })).includes('Ghosts'), false);
is('alone, with an empty list', pick(fresh, [], {}, [], [], love).map(s => s.title), ['Hearts']);
is('cleaned', clean({ likes: [{ title: ' X ', weight: 9, genres: ['Drama', 3] }, { title: '', weight: 1, genres: ['Drama'] }, { title: 'Y', weight: 'z', genres: ['Drama'] }], watched: ['The X', 'X', null], when: '2026' }),
  { likes: [{ title: 'X', weight: 2, genres: ['Drama', '3'] }], watched: ['x'] });
for (const o of [null, {}, { likes: [], watched: [] }, { likes: Array(801).fill({}), watched: [] }]) is('nothing kept', clean(o), null);
is('two services', together([love, null, love]).likes.length, 4);
is('none', together([null, null]), null);
console.log(n, 'cases', bad, 'misses');
process.exitCode = bad ? 1 : 0;
