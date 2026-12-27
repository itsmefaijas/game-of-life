(function () {
  'use strict';
  var L = window.Life, $ = function (id) { return document.getElementById(id); }, cv = $('cv'), ctx = cv.getContext('2d');
  var size = 10, g, gen = 0, timer = null, r = L.rule('B3/S23'), ghost = null, drawing = 0, past = [], hashes = [], pops = [], age = null, stampCells = null;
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
    var byAge = $('age').checked && age;
    ctx.fillStyle = '#74D3F4';
    for (var i = 0; i < g.c.length; i++) if (g.c[i]) { if (byAge) { var a = Math.min(age[i] || 1, 40); ctx.fillStyle = 'hsl(' + (200 - a * 4.5) + ',85%,' + (70 - a * 0.6) + '%)'; } ctx.fillRect((i % g.w) * size + 1, ((i / g.w) | 0) * size + 1, size - 1, size - 1); }
    if (size >= 10) { ctx.strokeStyle = 'rgba(255,255,255,.05)'; ctx.beginPath(); for (var x = 0; x <= g.w; x++) { ctx.moveTo(x * size + .5, 0); ctx.lineTo(x * size + .5, cv.height); } for (var y = 0; y <= g.h; y++) { ctx.moveTo(0, y * size + .5); ctx.lineTo(cv.width, y * size + .5); } ctx.stroke(); }
    $('gen').textContent = 'Generation ' + gen; $('pop').textContent = 'Population ' + L.population(g); $('back').disabled = !past.length; spark();
  }
  function spark() { var sc = $('spark'), x = sc.getContext && sc.getContext('2d'); if (!x) return; sc.width = cv.width || 800; x.clearRect(0, 0, sc.width, sc.height); if (pops.length < 2) return; var max = Math.max.apply(null, pops.concat(1)), n = pops.length; x.strokeStyle = '#1E9FE6'; x.lineWidth = 2; x.beginPath(); pops.forEach(function (p, k) { var px = k / (n - 1) * sc.width, py = sc.height - 4 - p / max * (sc.height - 8); if (k) x.lineTo(px, py); else x.moveTo(px, py); }); x.stroke(); }
  function resetHistory() { past = []; hashes = [L.hash(g)]; pops = [L.population(g)]; age = L.ages(null, g); $('verdict').textContent = ''; }
  function tick() {
    if ($('trail').checked) { ghost = ghost || new Uint8Array(g.c.length); for (var i = 0; i < g.c.length; i++) if (g.c[i]) ghost[i] = 1; }
    past.push({ g: g, gen: gen, age: age }); if (past.length > 200) past.shift();
    var n = L.step(g, r, $('wrap').checked); age = L.ages(age, n); g = n; gen++;
    hashes.push(L.hash(g)); if (hashes.length > 120) hashes.shift(); pops.push(L.population(g)); if (pops.length > 400) pops.shift();
    var v = L.verdict(hashes, L.population(g)); $('verdict').textContent = v.text; draw();
    if (v.kind === 'still' || v.kind === 'dead') { if (timer) pause(); }
  }
  function play() { if (timer) return pause(); timer = setInterval(tick, Math.round(1000 / +$('speed').value)); $('play').textContent = 'Pause'; }
  function pause() { clearInterval(timer); timer = null; $('play').textContent = 'Play'; }
  function cellAt(e) { var b = cv.getBoundingClientRect(), sx = cv.width / (b.width || cv.width), sy = cv.height / (b.height || cv.height), x = Math.floor((e.clientX - b.left) * sx / size), y = Math.floor((e.clientY - b.top) * sy / size); return x >= 0 && y >= 0 && x < g.w && y < g.h ? y * g.w + x : -1; }
  function paint(e) { var i = cellAt(e); if (i < 0) return; g.c[i] = drawing === 1 ? 1 : 0; age = L.ages(null, g); draw(); }
  cv.addEventListener('pointerdown', function (e) { var i = cellAt(e); if (i < 0) return;
    if ($('stamp').checked && stampCells && e.button !== 2) { var b = L.bounds(stampCells); L.place(g, stampCells, i % g.w - (b.w >> 1), ((i / g.w) | 0) - (b.h >> 1), $('wrap').checked); resetHistory(); draw(); return; }
    drawing = e.button === 2 || e.shiftKey ? 2 : g.c[i] ? 2 : 1; paint(e); });
  cv.addEventListener('pointermove', function (e) { if (drawing) paint(e); });
  document.addEventListener('pointerup', function () { drawing = 0; });
  cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  $('play').onclick = play; $('step').onclick = function () { pause(); tick(); };
  $('clear').onclick = function () { pause(); g = L.make(g.w, g.h); gen = 0; ghost = null; resetHistory(); draw(); };
  $('rand').onclick = function () { pause(); L.random(g, 0.25); gen = 0; ghost = null; resetHistory(); draw(); };
  $('back').onclick = function () { pause(); var p = past.pop(); if (!p) return; g = p.g; gen = p.gen; age = p.age; hashes.pop(); pops.pop(); $('verdict').textContent = ''; draw(); };
  function skip(n) { pause(); for (var k = 0; k < n; k++) tick(); }
  $('skip10').onclick = function () { skip(10); }; $('skip100').onclick = function () { skip(100); };
  $('age').onchange = draw;
  $('rot').onclick = function () { if (stampCells) { stampCells = L.rotate(stampCells); $('stampName').textContent = 'Stamp turned.'; } };
  $('flip').onclick = function () { if (stampCells) { stampCells = L.flip(stampCells); $('stampName').textContent = 'Stamp mirrored.'; } };
  $('useRule').onclick = function () { try { r = L.rule($('myRule').value); $('rmsg').textContent = ''; $('stampName').textContent = 'Using ' + r.text + '.'; hashes = [L.hash(g)]; } catch (e) { $('stampName').textContent = e.message + '.'; } };
  $('link').onclick = function () { var u = location.href.split('#')[0] + '#' + L.toLink(L.alive(g), r.text); try { history.replaceState(null, '', u); } catch (e) {} navigator.clipboard.writeText(u).then(function () { $('rmsg').textContent = 'Link copied. It opens this pattern.'; }); };
  $('png').onclick = function () { if (!cv.toBlob) return; cv.toBlob(function (b) { var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'life-gen-' + gen + '.png'; document.body.appendChild(a); a.click(); a.remove(); }); };
  document.addEventListener('keydown', function (e) { if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; if (e.key === ' ') { e.preventDefault(); play(); } else if (e.key === 'ArrowRight') { pause(); tick(); } else if (e.key === 'ArrowLeft') $('back').click(); else if (e.key === 'r' && stampCells) $('rot').click(); });
  $('speed').addEventListener('change', function () { if (timer) { pause(); play(); } });
  $('size').onchange = resize; $('trail').onchange = function () { ghost = null; draw(); };
  $('rule').onchange = function () { r = L.rule($('rule').value); };
  $('pat').onchange = function () {
    var p = $('pat').value; if (!p) return; var cells = L.parseRLE(L.PATTERNS[p]).cells; stampCells = cells; $('stampName').textContent = 'Stamp: ' + p + (($('stamp').checked) ? '. Click the grid to place it.' : '');
    if ($('stamp').checked) { $('pat').value = ''; return; }
    var w = Math.max.apply(null, cells.map(function (c) { return c[0]; })) + 1, h = Math.max.apply(null, cells.map(function (c) { return c[1]; })) + 1;
    L.place(g, cells, Math.floor((g.w - w) / 2), Math.floor((g.h - h) / 2), $('wrap').checked); $('pat').value = ''; resetHistory(); draw();
  };
  $('imp').onclick = function () {
    try { var p = L.parseRLE($('rle').value); if (!p.cells.length) throw new Error('No live cells found.'); if (p.rule && L.RULES[p.rule]) { $('rule').value = p.rule; r = L.rule(p.rule); }
      var w = Math.max.apply(null, p.cells.map(function (c) { return c[0]; })) + 1, h = Math.max.apply(null, p.cells.map(function (c) { return c[1]; })) + 1;
      pause(); g = L.make(g.w, g.h); gen = 0; L.place(g, p.cells, Math.floor((g.w - w) / 2), Math.floor((g.h - h) / 2)); resetHistory(); draw(); $('rmsg').textContent = 'Loaded ' + p.cells.length + ' cells.' + (w > g.w || h > g.h ? ' Part of the pattern is outside the grid; try a smaller cell size.' : '');
    } catch (e) { $('rmsg').textContent = 'Could not read that pattern: ' + e.message; }
  };
  $('exp').onclick = function () { $('rle').value = L.toRLE(L.alive(g), r.text); $('rmsg').textContent = 'Copy the text above to save your pattern.'; };
  window.addEventListener('resize', function () { clearTimeout(resize.t); resize.t = setTimeout(resize, 200); });
  resize();
  var fromHash = location.hash.length > 2 ? L.fromLink(location.hash.slice(1)) : null;
  if (fromHash && fromHash.cells.length) { r = L.rule(fromHash.rule); if (L.RULES[fromHash.rule]) $('rule').value = fromHash.rule; else $('myRule').value = fromHash.rule; var bb = L.bounds(fromHash.cells); L.place(g, fromHash.cells, Math.max(0, (g.w - bb.w) >> 1), Math.max(0, (g.h - bb.h) >> 1)); }
  else L.place(g, L.parseRLE(L.PATTERNS['Glider gun']).cells, 2, 2);
  resetHistory(); draw();
})();
