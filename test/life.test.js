const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../life.js');
function from(name, w, h, ox, oy, wrap) { return L.place(L.make(w, h), L.parseRLE(L.PATTERNS[name]).cells, ox, oy, wrap); }
test('oscillators and still life', () => {
  let g = from('Blinker', 5, 5, 1, 2); const g1 = L.step(g); assert.notDeepEqual(g1.c, g.c); assert.deepEqual(L.step(g1).c, g.c);
  const block = L.place(L.make(4, 4), [[1, 1], [2, 1], [1, 2], [2, 2]], 0, 0); assert.deepEqual(L.step(block).c, block.c);
  let p = from('Pulsar', 17, 17, 2, 2); const start = Array.from(p.c); for (let i = 0; i < 3; i++) p = L.step(p); assert.deepEqual(Array.from(p.c), start);
});
test('glider moves and wraps', () => {
  let g = from('Glider', 8, 8, 0, 0); for (let i = 0; i < 4; i++) g = L.step(g, null, true);
  assert.deepEqual(L.alive(g).sort(), L.alive(from('Glider', 8, 8, 1, 1)).sort());
  let w = from('Glider', 6, 6, 0, 0); for (let i = 0; i < 24; i++) w = L.step(w, null, true); assert.deepEqual(Array.from(w.c), Array.from(from('Glider', 6, 6, 0, 0).c));
  assert.equal(L.population(g), 5);
});
test('rules and RLE', () => {
  assert.deepEqual(L.rule('B36/S23').born.map((b, i) => b ? i : -1).filter(i => i >= 0), [3, 6]);
  assert.throws(() => L.rule('nope'), /B3\/S23/);
  const seeds = L.step(L.place(L.make(4, 4), [[1, 1], [2, 1]], 0, 0), L.rule('B2/S')); assert.equal(L.population(seeds), 4);
  for (const n of Object.keys(L.PATTERNS)) { const cells = L.parseRLE(L.PATTERNS[n]).cells; const back = L.parseRLE(L.toRLE(cells)).cells; assert.deepEqual(back.map(String).sort(), cells.map(String).sort(), n); }
  assert.equal(L.parseRLE('#N Glider\nx = 3, y = 3, rule = B3/S23\nbo$2bo$3o!').rule, 'B3/S23');
  assert.equal(L.parseRLE(L.PATTERNS['Glider gun']).cells.length, 36);
});
