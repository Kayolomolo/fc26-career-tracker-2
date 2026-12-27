// Draaien met: node tests/samenvoegen.test.js
const assert = require('assert');
const html = require('fs').readFileSync(__dirname + '/../index.html', 'utf8');
const code = html.split('/* samenvoegen:begin')[1].split('*/').slice(1).join('*/').split('/* samenvoegen:eind')[0];
const { samenvoegen } = new Function(code + '; return { samenvoegen };')();

const m = (id, extra) => ({ id, score: 1, ...extra });
const doc = (matches, extra) => ({ careers: [{ id: 'c1', matches, seasons: ['25/26'] }], ...extra });
const ids = d => d.careers[0].matches.map(x => x.id).join();
const basis = doc([m(2), m(1)]);

// Beide apparaten voegen iets toe: alles blijft, nieuwste vooraan.
assert.equal(ids(samenvoegen(basis, doc([m(3), m(2), m(1)]), doc([m(4), m(2), m(1)]))), '3,4,2,1');
// Verwijderen op één apparaat blijft verwijderd, ook als het andere iets toevoegt.
assert.equal(ids(samenvoegen(basis, doc([m(2)]), doc([m(4), m(2), m(1)]))), '4,2');
assert.equal(ids(samenvoegen(basis, doc([m(3), m(2), m(1)]), doc([m(2)]))), '3,2');
// Hier gewijzigd, daar verwijderd: de wijziging blijft bestaan.
assert.equal(ids(samenvoegen(basis, doc([m(2), m(1, { score: 9 })]), doc([m(2)]))), '2,1');
// Zelfde wedstrijd op beide gewijzigd, ander veld: allebei bewaard.
const beide = samenvoegen(basis, doc([m(2, { note: 'x' }), m(1)]), doc([m(2, { favorite: true }), m(1)]));
assert.deepEqual(beide.careers[0].matches[0], { id: 2, score: 1, note: 'x', favorite: true });
// Alleen hier iets gewijzigd: precies onze versie. Andere volgorde van velden telt niet als wijziging.
const lokaal = doc([m(1)]);
assert.equal(samenvoegen(basis, lokaal, { careers: [{ seasons: ['25/26'], matches: [{ score: 1, id: 2 }, m(1)], id: 'c1' }] }), lokaal);
// Nieuw seizoen achteraan, verwijderde kleur blijft weg.
assert.deepEqual(samenvoegen(['a'], ['a', 'b'], ['a', 'c']), ['a', 'c', 'b']);
assert.deepEqual(samenvoegen({ k: { x: 1, y: 1 } }, { k: { y: 1 } }, { k: { x: 1, y: 2 } }), { k: { y: 2 } });
console.log('samenvoegen: ok');
