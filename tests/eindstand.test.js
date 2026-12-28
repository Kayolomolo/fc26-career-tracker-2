// Draaien: node tests/eindstand.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const pak = r => html.match(r)[0];
const { leesEindstand, loopMee, LEAGUES, ROUND_OPTIONS } = new Function([
  pak(/const LEAGUES = \{[\s\S]*?\n\};/), pak(/const ROUND_OPTIONS = .*/), pak(/const EURO_COMPS = .*/),
  pak(/function matchOutcome\([\s\S]*?\n\}/), pak(/\/\* eindstand:begin[\s\S]*?\/\* eindstand:eind \*\//),
  'return { leesEindstand, loopMee, LEAGUES, ROUND_OPTIONS };'].join('\n'))();

const T = 'Real Betis';
const m = (comp, ronde, voor, tegen, x = {}) => ({ season: '27/28', comp, home: T, away: 'X', homeScore: voor, awayScore: tegen, penalties: null, day: typeof ronde === 'number' ? ronde : 0, round: typeof ronde === 'number' ? '' : ronde, ...x });
// Nieuwste vooraan, zoals in de app.
const lees = (...ms) => leesEindstand({ team: T, matches: ms.reverse() }, '27/28', LEAGUES.es.trophies, 'La Liga');

// punten: winst 3, gelijk 1, verlies 0; uitwedstrijden, andere seizoenen en andere clubs
assert.strictEqual(lees(m('La Liga', 1, 2, 0), m('La Liga', 2, 1, 1), m('La Liga', 3, 0, 1), m('La Liga', 4, 0, 5, { home: 'X', away: T }),
  m('La Liga', 5, 3, 0, { season: '26/27' }), m('La Liga', 6, 3, 0, { home: 'Y' }), m('Segunda Division', 1, 3, 0)).league_pts, '7');
// zonder wedstrijden blijft alles leeg
assert.deepStrictEqual(lees(), {});
// Champions League gespeeld: andere Europese bekers niet van toepassing
let s = lees(m('Champions League', 'Groepsfase speeldag 8', 1, 0), m('Champions League', 'Tussenronde terug', 0, 2));
assert.deepStrictEqual([s.cl, s.europa, s.conference, s.cup, s.super], ['Tussenronde', ...Array(4).fill('Niet deelgenomen')]);
assert.strictEqual(s.league_pts, undefined);
// de verste ronde telt, ook als een oudere wedstrijd later is ingevoerd
assert.strictEqual(lees(m('Copa del Rey', 'Kwartfinale', 0, 1), m('Copa del Rey', 'Eerste ronde', 4, 0)).cup, 'Kwartfinale');
// finale: gewonnen, verloren, na penalty's, en gelijk zonder penalty's (dan kiest de gebruiker)
const fin = (a, b, p) => lees(m('Europa League', 'Halve finale terug', 1, 0), m('Europa League', 'Finale', a, b, { penalties: p || null })).europa;
assert.deepStrictEqual([fin(2, 1), fin(0, 1), fin(1, 1, { home: 5, away: 4 }), fin(1, 1, { home: 3, away: 4 }), fin(1, 1)], ['Winnaar', 'Finalist', 'Winnaar', 'Finalist', '']);
// supercup met halve finale en finale: de laatste wedstrijd telt
assert.strictEqual(lees(m('Supercopa', 1, 3, 0), m('Supercopa', 2, 0, 1)).super, 'Verliezer');
assert.strictEqual(lees(m('Supercopa', 1, 3, 0), m('Supercopa', 2, 2, 1)).super, 'Winnaar');
// elke ronde die je bij een wedstrijd kunt kiezen, levert een resultaat op dat in de lijst staat
for (const [id, comp] of [['match-round', 'Champions League'], ['match-cup-round', 'Copa del Rey']])
  for (const [, r] of pak(new RegExp(`<select id="${id}">.*?</select>`)).matchAll(/<option>(.*?)<\/option>/g))
    assert(ROUND_OPTIONS.includes(lees(m(comp, r, 1, 0))[comp === 'Copa del Rey' ? 'cup' : 'cl']), r);
// elke prijs in elk land hoort bij een competitie die je bij een wedstrijd kunt kiezen
for (const l of Object.values(LEAGUES)) for (const t of l.trophies) assert(t.type === 'pos' || l.comps.includes(t.label), t.label);
// verder gespeeld na het opslaan: punten en rondes lopen mee, wat zelf hoger is ingevuld blijft staan
const mee = (st, auto) => loopMee(st, auto, LEAGUES.es.trophies);
assert.deepStrictEqual(mee({ league: '2', league_pts: '47', cl: 'Tussenronde', cup: 'Niet deelgenomen', super: 'Verliezer' }, { league_pts: '50', cl: 'Achtste finale', cup: 'Kwartfinale', super: 'Winnaar' }),
  { league: '2', league_pts: '50', cl: 'Achtste finale', cup: 'Kwartfinale', super: 'Verliezer' });
assert.deepStrictEqual(mee({ league_pts: '82', cl: 'Winnaar', europa: '' }, { league_pts: '9', cl: 'Kwartfinale', europa: 'Niet deelgenomen' }), { league_pts: '82', cl: 'Winnaar', europa: 'Niet deelgenomen' });
assert.deepStrictEqual(mee({ league_pts: '82' }, {}), { league_pts: '82' });
console.log('eindstand: ok');
