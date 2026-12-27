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
test('new patterns behave', () => {
  for (const n of ['Block', 'Beehive', 'Loaf']) { const g = from(n, 8, 8, 2, 2); assert.deepEqual(Array.from(L.step(g).c), Array.from(g.c), n); }
  let m = from('Middleweight spaceship', 30, 12, 2, 3); const p0 = L.population(m); for (let i = 0; i < 4; i++) m = L.step(m); assert.equal(L.population(m), p0);
  let h = from('Heavyweight spaceship', 30, 12, 2, 3); const q0 = L.population(h); for (let i = 0; i < 4; i++) h = L.step(h); assert.equal(L.population(h), q0);
  let pd = from('Pentadecathlon', 20, 20, 5, 8); const s = Array.from(pd.c); pd = L.run(pd, null, false, 15); assert.deepEqual(Array.from(pd.c), s);
});
test('rotate, flip, verdict, ages, links', () => {
  const gl = L.parseRLE(L.PATTERNS.Glider).cells; let r = gl; for (let i = 0; i < 4; i++) r = L.rotate(r); assert.deepEqual(r.map(String).sort(), gl.map(String).sort());
  assert.deepEqual(L.bounds(L.rotate(L.parseRLE('3o!').cells)), { w: 1, h: 3 }); assert.deepEqual(L.flip(L.flip(gl)).map(String).sort(), gl.map(String).sort());
  let g = from('Blinker', 5, 5, 1, 2); const hs = []; for (let i = 0; i < 4; i++) { hs.push(L.hash(g)); g = L.step(g); }
  assert.deepEqual(L.verdict(hs, 3), { kind: 'cycle', period: 2, text: 'Repeats every 2 generations.' });
  assert.equal(L.verdict(['a', 'a'], 4).kind, 'still'); assert.equal(L.verdict(['a'], 0).kind, 'dead'); assert.equal(L.verdict(['a', 'b'], 4).kind, 'running');
  const block = L.place(L.make(4, 4), [[1, 1], [2, 1], [1, 2], [2, 2]], 0, 0); let a = L.ages(null, block); a = L.ages(a, block); assert.equal(a[5], 2); assert.equal(a[0], 0);
  const link = L.toLink(gl, 'B36/S23'), back = L.fromLink(link); assert.equal(back.rule, 'B36/S23'); assert.deepEqual(back.cells.map(String).sort(), gl.map(String).sort());
  assert.equal(L.fromLink('%%%'), null); assert.equal(L.fromLink(encodeURIComponent('nope|o!')), null);
});
