/* Life-like cellular automata. Browser: window.Life. Node: require('./life.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Life = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var RULES = { 'B3/S23': 'Conway (classic)', 'B36/S23': 'HighLife', 'B2/S': 'Seeds', 'B3678/S34678': 'Day & Night', 'B3/S12345': 'Maze' };
  /** "B3/S23" → {born:[..9 bools], survive:[..]} */
  function rule(s) {
    var m = /^B([0-8]*)\/S([0-8]*)$/i.exec(String(s || '').replace(/\s/g, '')); if (!m) throw new Error('Rule must look like B3/S23');
    var b = new Array(9).fill(false), sv = new Array(9).fill(false); m[1].split('').forEach(function (d) { b[+d] = true; }); m[2].split('').forEach(function (d) { sv[+d] = true; });
    return { born: b, survive: sv, text: 'B' + m[1] + '/S' + m[2] };
  }
  function make(w, h) { return { w: w, h: h, c: new Uint8Array(w * h) }; }
  /** next generation */
  function step(g, r, wrap) {
    r = r || rule('B3/S23'); var w = g.w, h = g.h, c = g.c, n = new Uint8Array(w * h);
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var k = 0;
      for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue; var nx = x + dx, ny = y + dy;
        if (wrap) { nx = (nx + w) % w; ny = (ny + h) % h; } else if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        k += c[ny * w + nx];
      }
      var i = y * w + x; n[i] = c[i] ? (r.survive[k] ? 1 : 0) : (r.born[k] ? 1 : 0);
    }
    return { w: w, h: h, c: n };
  }
  function population(g) { var p = 0; for (var i = 0; i < g.c.length; i++) p += g.c[i]; return p; }
  /** RLE (the common Life pattern format) → list of [x,y] */
  function parseRLE(text) {
    var lines = String(text || '').split(/\r?\n/).filter(function (l) { return !/^#/.test(l); }), body = '', rl = null;
    lines.forEach(function (l) { if (/^\s*x\s*=/.test(l)) { var m = /rule\s*=\s*([^\s,]+)/i.exec(l); if (m) rl = m[1]; } else body += l.trim(); });
    var cells = [], x = 0, y = 0, num = '';
    for (var i = 0; i < body.length; i++) {
      var ch = body[i];
      if (/\d/.test(ch)) { num += ch; continue; }
      var n = num ? +num : 1; num = '';
      if (ch === 'b' || ch === '.') x += n; else if (ch === 'o' || /[A-Z]/.test(ch)) { for (var k = 0; k < n; k++) cells.push([x++, y]); } else if (ch === '$') { y += n; x = 0; } else if (ch === '!') break;
    }
    return { cells: cells, rule: rl };
  }
  function toRLE(cells, r) {
    if (!cells.length) return 'x = 0, y = 0, rule = ' + (r || 'B3/S23') + '\n!';
    var minX = Math.min.apply(null, cells.map(function (c) { return c[0]; })), minY = Math.min.apply(null, cells.map(function (c) { return c[1]; }));
    var pts = cells.map(function (c) { return [c[0] - minX, c[1] - minY]; }), W = Math.max.apply(null, pts.map(function (c) { return c[0]; })) + 1, H = Math.max.apply(null, pts.map(function (c) { return c[1]; })) + 1;
    var set = {}; pts.forEach(function (p) { set[p[0] + ',' + p[1]] = 1; });
    var rows = [];
    for (var y = 0; y < H; y++) { var s = '', run = 0, cur = null; for (var x = 0; x < W; x++) { var v = set[x + ',' + y] ? 'o' : 'b'; if (v === cur) run++; else { if (cur) s += (run > 1 ? run : '') + cur; cur = v; run = 1; } } if (cur === 'o') s += (run > 1 ? run : '') + cur; rows.push(s); }
    var out = rows.join('$').replace(/\$+$/, '') + '!';
    return 'x = ' + W + ', y = ' + H + ', rule = ' + (r || 'B3/S23') + '\n' + out.replace(/(.{1,68})/g, '$1\n').trim();
  }
  function place(g, cells, ox, oy, wrap) { cells.forEach(function (c) { var x = c[0] + ox, y = c[1] + oy; if (wrap) { x = (x % g.w + g.w) % g.w; y = (y % g.h + g.h) % g.h; } if (x >= 0 && y >= 0 && x < g.w && y < g.h) g.c[y * g.w + x] = 1; }); return g; }
  function alive(g) { var out = []; for (var i = 0; i < g.c.length; i++) if (g.c[i]) out.push([i % g.w, (i / g.w) | 0]); return out; }
  var PATTERNS = {
    'Glider': 'bo$2bo$3o!', 'Blinker': '3o!', 'Toad': 'b3o$3o!', 'Beacon': '2o$2o$2b2o$2b2o!',
    'Pulsar': '2b3o3b3o2b2$o4bobo4bo$o4bobo4bo$o4bobo4bo$2b3o3b3o2b2$2b3o3b3o2b$o4bobo4bo$o4bobo4bo$o4bobo4bo2$2b3o3b3o!',
    'Lightweight spaceship': 'bo2bo$o4b$o3bo$4o!', 'R-pentomino': 'b2o$2o$bo!', 'Acorn': 'bo5b$3bo3b$2o2b3o!', 'Diehard': '6bob$2o6b$bo3b3o!',
    'Glider gun': '24bo$22bobo$12b2o6b2o12b2o$11bo3bo4b2o12b2o$2o8bo5bo3b2o$2o8bo3bob2o4bobo$10bo5bo7bo$11bo3bo$12b2o!'
  };
  PATTERNS['Block'] = '2o$2o!'; PATTERNS['Beehive'] = 'b2o$o2bo$b2o!'; PATTERNS['Loaf'] = 'b2o$o2bo$bobo$2bo!';
  PATTERNS['Middleweight spaceship'] = '3bo2b$bo3bo$o5b$o4bo$5ob!'; PATTERNS['Heavyweight spaceship'] = '3b2o2b$bo4bo$o6b$o5bo$6o!';
  PATTERNS['Pentadecathlon'] = '2bo4bo2b$2ob4ob2o$2bo4bo2b!'; PATTERNS['Pi-heptomino'] = '3o$obo$obo!';
  /** turn a list of [x,y] a quarter turn clockwise, and mirror it */
  function norm(cells) { if (!cells.length) return []; var mx = Math.min.apply(null, cells.map(function (c) { return c[0]; })), my = Math.min.apply(null, cells.map(function (c) { return c[1]; })); return cells.map(function (c) { return [c[0] - mx, c[1] - my]; }); }
  function rotate(cells) { return norm(cells.map(function (c) { return [-c[1], c[0]]; })); }
  function flip(cells) { return norm(cells.map(function (c) { return [-c[0], c[1]]; })); }
  function bounds(cells) { if (!cells.length) return { w: 0, h: 0 }; var n = norm(cells); return { w: Math.max.apply(null, n.map(function (c) { return c[0]; })) + 1, h: Math.max.apply(null, n.map(function (c) { return c[1]; })) + 1 }; }
  /** a short fingerprint of the grid, to spot repeats */
  function hash(g) { var h1 = 2166136261, h2 = 0; for (var i = 0; i < g.c.length; i++) if (g.c[i]) { h1 = Math.imul(h1 ^ i, 16777619) >>> 0; h2 = (h2 + i * 2654435761) >>> 0; } return h1.toString(36) + '.' + h2.toString(36); }
  /** history of fingerprints → what the pattern is doing now */
  function verdict(hashes, pop) {
    if (pop === 0) return { kind: 'dead', text: 'Everything has died out.' };
    var last = hashes[hashes.length - 1];
    for (var p = 1; p <= Math.min(60, hashes.length - 1); p++) if (hashes[hashes.length - 1 - p] === last) return p === 1 ? { kind: 'still', period: 1, text: 'Settled into a still life.' } : { kind: 'cycle', period: p, text: 'Repeats every ' + p + ' generations.' };
    return { kind: 'running', text: '' };
  }
  /** cell ages: how many generations each live cell has stayed alive */
  function ages(prev, g) { var a = new Uint16Array(g.c.length); for (var i = 0; i < g.c.length; i++) a[i] = g.c[i] ? Math.min(65535, ((prev && prev[i]) || 0) + 1) : 0; return a; }
  /** jump n generations at once */
  function run(g, r, wrap, n) { for (var i = 0; i < n; i++) g = step(g, r, wrap); return g; }
  /** a pattern for a link: rule and RLE body, made safe for a URL */
  function toLink(cells, r) { var t = toRLE(cells, r).split('\n'), body = t.slice(1).join(''); return encodeURIComponent((r || 'B3/S23') + '|' + body); }
  function fromLink(s) { try { var p = decodeURIComponent(s).split('|'); if (p.length !== 2) return null; rule(p[0]); return { rule: p[0], cells: parseRLE(p[1]).cells }; } catch (e) { return null; } }
  function random(g, density, r) { r = r || Math.random; for (var i = 0; i < g.c.length; i++) g.c[i] = r() < density ? 1 : 0; return g; }
  return { rotate: rotate, flip: flip, bounds: bounds, hash: hash, verdict: verdict, ages: ages, run: run, toLink: toLink, fromLink: fromLink, RULES: RULES, PATTERNS: PATTERNS, rule: rule, make: make, step: step, population: population, parseRLE: parseRLE, toRLE: toRLE, place: place, alive: alive, random: random };
});
