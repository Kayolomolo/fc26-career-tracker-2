// Draaien: node tests/werelden.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const blok = html.match(/\/\* werelden:begin[\s\S]*?\/\* werelden:eind \*\//)[0];
const { THEMAS, wereldVan, rgb, licht } = new Function(blok + '; return { THEMAS, wereldVan, rgb, licht };')();
const LEAGUES = new Function(html.match(/const LEAGUES = \{[\s\S]*?\n\};/)[0] + '; return LEAGUES;')();

const kleur = s => licht(s[0] === '#' ? rgb(s) : s.match(/\d+/g).map(Number));
const contrast = (a, b) => { const [x, y] = [kleur(a), kleur(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const leesbaar = (w, naam) => {
  assert(contrast(w.a, w.ink) >= 4.5, naam + ': knoptekst');
  assert(contrast(w.tekst, '#1C1C1E') >= 4.5, naam + ': kleur op een kaart');
  assert(contrast(w.tekst, '#0A0A0C') >= 4.5, naam + ': kop op de achtergrond');
};

// Elke competitie heeft een eigen wereld, en alles is leesbaar.
for (const comp of Object.values(LEAGUES).flatMap(l => l.comps)) {
  assert(THEMAS[comp], comp + ' heeft geen wereld');
  leesbaar(wereldVan(comp), comp);
}
// Ook met een eigen kleur, hoe licht of donker ook.
for (const soort of ['Eredivisie', 'Champions League', 'FA Cup', 'Premier League', 'Europa League'])
  for (const k of ['#000000', '#ffffff', '#808080', '#0000ff', '#ffff00', '#ff0000']) leesbaar(wereldVan(soort, k), soort + ' ' + k);
// Kapotte kleur of onbekende competitie: gewoon de standaard.
for (const fout of ['rood', '#fff', '"><script>', null, undefined, 5]) assert.deepStrictEqual(wereldVan('Eredivisie', fout), wereldVan('Eredivisie'));
leesbaar(wereldVan('Onbekende cup'), 'onbekend');
console.log('werelden: ok');
