// Draaien: node tests/opstelling.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const blok = html.match(/\/\* opstelling:begin[\s\S]*?\/\* opstelling:eind \*\//)[0];
const formaties = html.match(/const FORMATIONS = \{[\s\S]*?\n\};/)[0];
const { verplaats, getSpotAssignments, FORMATIONS } = new Function(formaties + blok + '; return { verplaats, getSpotAssignments, FORMATIONS };')();

const maak = (n, extra) => ({ formation: '4-3-3', players: Array.from({ length: 16 }, (_, i) => ({ id: 'p' + i, name: 'S' + i, position: (FORMATIONS['4-3-3'][i] || { p: 'CM' }).p, starter: i < n, ...(extra && extra(i)) })) });
const veld = c => Object.fromEntries(Object.entries(getSpotAssignments(c)).map(([i, p]) => [i, p.id]));
const klopt = c => {
  assert.strictEqual(new Set(c.players.map(p => p.id)).size, 16);
  const plekken = c.players.filter(p => p.starter).map(p => p.spotIndex);
  assert.strictEqual(new Set(plekken).size, plekken.length, 'twee spelers op een plek');
  assert(plekken.length <= 11);
};

// Oude gegevens zonder vaste plek (spotIndex ontbreekt), en nieuwe met.
for (const extra of [undefined, i => ({ spotIndex: i < 11 ? i : -1 })]) {
  let c = maak(11, extra), voor = veld(c);
  verplaats(c, voor[9], { plek: 0 }); klopt(c);                       // ruilen op het veld
  assert.deepStrictEqual(veld(c), { ...voor, 0: voor[9], 9: voor[0] });
  c = maak(11, extra); verplaats(c, 'p13', { plek: 4 }); klopt(c);    // van de bank erin
  assert.deepStrictEqual(veld(c), { ...voor, 4: 'p13' });
  assert.strictEqual(c.players.find(p => p.id === voor[4]).starter, false);
  c = maak(11, extra); verplaats(c, voor[2], { bank: true }); klopt(c); // naar de bank, de rest blijft staan
  const zonder = { ...voor }; delete zonder[2];
  assert.deepStrictEqual(veld(c), zonder);
  verplaats(c, voor[5], { plek: 2 }); klopt(c);                       // naar een lege plek
  const na = { ...zonder, 2: voor[5] }; delete na[5];
  assert.deepStrictEqual(veld(c), na);
  c = maak(11, extra); verplaats(c, voor[3], { plek: 3 }); klopt(c);  // op zichzelf: niets verandert
  assert.deepStrictEqual(veld(c), voor);
}
// Meer dan 11 basisspelers: niemand verdwijnt, wie niet past gaat naar de bank.
const vol = maak(14); verplaats(vol, 'p13', { plek: 1 }); klopt(vol);
assert.strictEqual(vol.players.length, 16);
assert.strictEqual(veld(vol)[1], 'p13');
verplaats(vol, 'bestaat-niet', { plek: 1 }); klopt(vol);
console.log('opstelling: ok');
