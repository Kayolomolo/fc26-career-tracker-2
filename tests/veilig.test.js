// Draaien: node tests/veilig.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const functie = naam => html.match(new RegExp(`^function ${naam}\\([\\s\\S]*?^}`, 'm'))[0];
const { schoon } = new Function(functie('schoon') + '; return { schoon };')();

// Een id komt los in onclick="..." te staan: er mag nooit code in kunnen, ook niet via een lijst.
const kwaad = '1);window.HACK=7;(0';
for (const id of [kwaad, [kwaad], [[kwaad]]]) assert(/^[\w-]*$/.test(String(schoon({ id }).id)), 'id: ' + JSON.stringify(id));
assert.strictEqual(schoon({ id: 1735380000000 }).id, 1735380000000);
assert.deepStrictEqual(schoon({ matches: [{ id: 5, note: '<img src=x>' }] }), { matches: [{ id: 5, note: '‹img src=x›' }] });
// Een importbestand kan van een ander komen en gaat dus ook door schoon.
assert(html.includes('schoon(JSON.parse(jsonStr))'), 'import wordt niet schoongemaakt');
// Alles van een andere website wordt gecontroleerd.
const extern = html.match(/<(script|link)[^>]*(src|href)="https:[^>]*>/g);
assert.strictEqual(extern.length, 4);
for (const t of extern) assert(/integrity="sha(384|512)-/.test(t) && t.includes('crossorigin="anonymous"'), t);
console.log('veilig: ok');
