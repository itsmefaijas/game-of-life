(function () {
  'use strict';
  var L = window.Life, $ = function (id) { return document.getElementById(id); }, cv = $('cv'), ctx = cv.getContext('2d');
  var size = 10, g, gen = 0, timer = null, r = L.rule('B3/S23'), ghost = null, drawing = 0;
  Object.keys(L.PATTERNS).forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = k; $('pat').appendChild(o); });
  Object.keys(L.RULES).forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = L.RULES[k] + ' (' + k + ')'; $('rule').appendChild(o); });
  function resize() {
    size = +$('size').value; var wpx = Math.min(1000, (cv.parentNode.clientWidth || 800) - 4); if (wpx < 200) wpx = 800;
    var W = Math.floor(wpx / size), H = Math.floor(Math.min(600, window.innerHeight * 0.6 || 500) / size); if (H < 10) H = 50;
    var old = g; g = L.make(W, H); if (old) L.place(g, L.alive(old), Math.floor((W - old.w) / 2), Math.floor((H - old.h) / 2));
    cv.width = W * size; cv.height = H * size; ghost = null; draw();
  }
  function draw() {
    if (!ctx) return; ctx.fillStyle = '#05121f'; ctx.fillRect(0, 0, cv.width, cv.height);
    if (ghost && $('trail').checked) { ctx.fillStyle = 'rgba(30,159,230,.18)'; for (var j = 0; j < ghost.length; j++) if (ghost[j]) ctx.fillRect((j % g.w) * size, ((j / g.w) | 0) * size, size, size); }
    ctx.fillStyle = '#74D3F4';
    for (var i = 0; i < g.c.length; i++) if (g.c[i]) ctx.fillRect((i % g.w) * size + 1, ((i / g.w) | 0) * size + 1, size - 1, size - 1);
    if (size >= 10) { ctx.strokeStyle = 'rgba(255,255,255,.05)'; ctx.beginPath(); for (var x = 0; x <= g.w; x++) { ctx.moveTo(x * size + .5, 0); ctx.lineTo(x * size + .5, cv.height); } for (var y = 0; y <= g.h; y++) { ctx.moveTo(0, y * size + .5); ctx.lineTo(cv.width, y * size + .5); } ctx.stroke(); }
    $('gen').textContent = 'Generation ' + gen; $('pop').textContent = 'Population ' + L.population(g);
  }
  function tick() {
    if ($('trail').checked) { ghost = ghost || new Uint8Array(g.c.length); for (var i = 0; i < g.c.length; i++) if (g.c[i]) ghost[i] = 1; }
    var n = L.step(g, r, $('wrap').checked), same = true; for (var k = 0; k < n.c.length; k++) if (n.c[k] !== g.c[k]) { same = false; break; }
    g = n; gen++; draw(); if (same && timer) { pause(); $('gen').textContent += ' · stable'; }
  }
  function play() { if (timer) return pause(); timer = setInterval(tick, Math.round(1000 / +$('speed').value)); $('play').textContent = 'Pause'; }
  function pause() { clearInterval(timer); timer = null; $('play').textContent = 'Play'; }
  function cellAt(e) { var b = cv.getBoundingClientRect(), sx = cv.width / (b.width || cv.width), sy = cv.height / (b.height || cv.height), x = Math.floor((e.clientX - b.left) * sx / size), y = Math.floor((e.clientY - b.top) * sy / size); return x >= 0 && y >= 0 && x < g.w && y < g.h ? y * g.w + x : -1; }
  function paint(e) { var i = cellAt(e); if (i < 0) return; g.c[i] = drawing === 1 ? 1 : 0; draw(); }
  cv.addEventListener('pointerdown', function (e) { var i = cellAt(e); if (i < 0) return; drawing = e.button === 2 || e.shiftKey ? 2 : g.c[i] ? 2 : 1; paint(e); });
  cv.addEventListener('pointermove', function (e) { if (drawing) paint(e); });
  document.addEventListener('pointerup', function () { drawing = 0; });
  cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  $('play').onclick = play; $('step').onclick = function () { pause(); tick(); };
  $('clear').onclick = function () { pause(); g = L.make(g.w, g.h); gen = 0; ghost = null; draw(); };
  $('rand').onclick = function () { pause(); L.random(g, 0.25); gen = 0; ghost = null; draw(); };
  $('speed').addEventListener('change', function () { if (timer) { pause(); play(); } });
  $('size').onchange = resize; $('trail').onchange = function () { ghost = null; draw(); };
  $('rule').onchange = function () { r = L.rule($('rule').value); };
  $('pat').onchange = function () {
    var p = $('pat').value; if (!p) return; var cells = L.parseRLE(L.PATTERNS[p]).cells, w = Math.max.apply(null, cells.map(function (c) { return c[0]; })) + 1, h = Math.max.apply(null, cells.map(function (c) { return c[1]; })) + 1;
    L.place(g, cells, Math.floor((g.w - w) / 2), Math.floor((g.h - h) / 2), $('wrap').checked); $('pat').value = ''; draw();
  };
  $('imp').onclick = function () {
    try { var p = L.parseRLE($('rle').value); if (!p.cells.length) throw new Error('No live cells found.'); if (p.rule && L.RULES[p.rule]) { $('rule').value = p.rule; r = L.rule(p.rule); }
      var w = Math.max.apply(null, p.cells.map(function (c) { return c[0]; })) + 1, h = Math.max.apply(null, p.cells.map(function (c) { return c[1]; })) + 1;
      pause(); g = L.make(g.w, g.h); gen = 0; L.place(g, p.cells, Math.floor((g.w - w) / 2), Math.floor((g.h - h) / 2)); draw(); $('rmsg').textContent = 'Loaded ' + p.cells.length + ' cells.' + (w > g.w || h > g.h ? ' Part of the pattern is outside the grid; try a smaller cell size.' : '');
    } catch (e) { $('rmsg').textContent = 'Could not read that pattern: ' + e.message; }
  };
  $('exp').onclick = function () { $('rle').value = L.toRLE(L.alive(g), r.text); $('rmsg').textContent = 'Copy the text above to save your pattern.'; };
  window.addEventListener('resize', function () { clearTimeout(resize.t); resize.t = setTimeout(resize, 200); });
  resize(); L.place(g, L.parseRLE(L.PATTERNS['Glider gun']).cells, 2, 2); draw();
})();
