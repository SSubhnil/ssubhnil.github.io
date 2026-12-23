/* Two small interactive figures for the post on how coding agents reverse engineer.
   Mounts on <div data-widget="try-it"> and <div data-widget="trials">.
   No libraries, no network requests, no storage. Every class and id starts with "rew-".
   Generated from src/widgets.src.js by build.py, which fills in the trial data. */
(function () {
  'use strict';

  var SVG = 'http://www.w3.org/2000/svg';
  var uid = 0;

  // ---------- Small helpers ----------

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    for (var i = 3; i < arguments.length; i++) if (arguments[i]) n.appendChild(arguments[i]);
    return n;
  }
  function s(tag, attrs, text) {
    var n = document.createElementNS(SVG, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    return n;
  }
  function button(cls, text, onClick) {
    var b = el('button', 'rew-btn ' + (cls || ''), text);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  }
  function slider(min, max, step, value, label) {
    var r = el('input', 'rew-range');
    r.type = 'range';
    r.min = min; r.max = max; r.step = step; r.value = value;
    r.setAttribute('aria-label', label);
    return r;
  }
  function fillTrack(r) {
    r.style.setProperty('--rew-pos', (100 * (r.value - r.min)) / (r.max - r.min) + '%');
  }
  function commas(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  // ====================================================================
  // Figure 1: try it
  // ====================================================================

  // Control stops. The number of combinations printed in the figure is
  // (FALL.length * REST.length) to the power of the number of sources.
  var FALL = [1, 2, 3, 4, 5];     // seconds
  var REST = [20, 40, 60, 80];    // per cent of full height
  var LEVELS = [
    { starts: [0], end: 7, name: 'One instrument', first: [[4, 20]] },
    { starts: [0, 1], end: 8, name: 'Two instruments', first: [[3, 40], [5, 20]] },
    { starts: [0, 1, 2, 3], end: 9, name: 'Four instruments', first: [[2, 60], [4, 20], [3, 40], [5, 40]] }
  ];
  var GUESS = [2, 60];            // where every source begins
  var FULL = 300;                 // full height in integer units, so comparison is exact

  function combos(n) { return Math.pow(FALL.length * REST.length, n); }

  // Height of one source t whole seconds after it starts, in units of 1/300.
  function height(set, t) {
    var fall = set[0], drop = 3 * (100 - set[1]);
    return t >= fall ? FULL - drop : FULL - (drop * t) / fall; // whole: fall divides 60, drop is a multiple of 60
  }
  // Sum of the sources that have started by second g, read at second t.
  function sum(sets, starts, g, t) {
    var v = 0;
    for (var i = 0; i < sets.length; i++) if (starts[i] <= g) v += height(sets[i], t - starts[i]);
    return v;
  }
  // The last second up to which two outputs are identical; null if they never differ.
  // Between whole seconds both outputs are straight lines, so whole seconds are enough.
  function firstDifference(a, b, level) {
    for (var g = 0; g < level.end; g++)
      if (sum(a, level.starts, g, g + 1) !== sum(b, level.starts, g, g + 1)) return g;
    return null;
  }
  // How many combinations of settings give exactly this output.
  function solutions(target, level) {
    var n = target.length, S = FALL.length * REST.length, found = 0;
    var want = [];
    for (var g = 0; g < level.end; g++) want.push(sum(target, level.starts, g, g + 1));
    var all = [];
    FALL.forEach(function (f) { REST.forEach(function (r) { all.push([f, r]); }); });
    // Seconds that lie before the next start depend only on the sources so far.
    (function add(k, sets) {
      if (k === n) { if (firstDifference(target, sets, level) === null) found++; return; }
      var until = k + 1 < n ? level.starts[k + 1] : level.end;
      for (var i = 0; i < S; i++) {
        var next = sets.concat([all[i]]), ok = true;
        for (var g = level.starts[k]; g < until && ok; g++) ok = sum(next, level.starts, g, g + 1) === want[g];
        if (ok) add(k + 1, next);
      }
    })(0, []);
    return found;
  }
  function same(a, b) { return a.join() === b.join(); }
  function randomTarget(level, old) {
    for (;;) {
      var t = level.starts.map(function () {
        return [FALL[Math.floor(Math.random() * FALL.length)], REST[Math.floor(Math.random() * REST.length)]];
      });
      var start = level.starts.map(function () { return GUESS; });
      if (!same(t, old) && !same(t, start) && solutions(t, level) === 1) return t;
    }
  }

  function tryIt(root) {
    var id = 'rew-t' + ++uid;
    var states = LEVELS.map(function (l) { return { level: l, target: l.first, sets: null, tried: null, shown: false }; });
    states.forEach(reset);
    var st = states[0], width = 0;

    function reset(q) {
      q.sets = q.level.starts.map(function () { return GUESS.slice(); });
      q.tried = {};
      q.tried[q.sets.join()] = 1;
      q.shown = false;
    }

    var w = el('div', 'rew-w rew-try');
    var levels = el('div', 'rew-levels');
    levels.setAttribute('role', 'group');
    levels.setAttribute('aria-label', 'Number of instruments');
    var levelBtns = LEVELS.map(function (l, i) {
      var b = button('rew-level', null, function () { st = states[i]; buildControls(); render(); });
      b.appendChild(el('span', 'rew-level-name', l.name));
      b.appendChild(el('span', 'rew-level-n', commas(combos(l.starts.length)) + ' combinations'));
      levels.appendChild(b);
      return b;
    });

    var plot = el('div', 'rew-plot');
    var status = el('p', 'rew-status');
    status.setAttribute('role', 'status');
    status.id = id + '-status';
    var sText = el('span'), sStrong = el('strong');
    status.appendChild(sStrong);
    status.appendChild(sText);

    var controls = el('div', 'rew-controls');
    var tried = el('p', 'rew-tried');
    var bar = el('div', 'rew-bar', null,
      button('', 'New curve', function () {
        st.target = randomTarget(st.level, st.target);
        reset(st);
        buildControls();
        render();
      }),
      button('', 'Show the answer', function () {
        st.sets = st.target.map(function (x) { return x.slice(); });
        st.shown = true;
        buildControls();
        render();
      }), tried);

    var lead = el('p', 'rew-lead', 'The settings behind the grey curve are hidden. Move the sliders until your curve is identical to it.');
    [lead, el('p', 'rew-small', 'Number of instruments'), levels, plot, status, controls, bar].forEach(function (n) { w.appendChild(n); });
    root.replaceChildren(w);

    function buildControls() {
      controls.replaceChildren();
      controls.appendChild(el('div', 'rew-row rew-row-head', null, el('span'), el('span', '', 'Fall time'), el('span', '', 'Resting level')));
      st.sets.forEach(function (set, i) {
        var row = el('div', 'rew-row');
        row.appendChild(el('span', 'rew-src', 'Instrument ' + (i + 1)));
        [[0, FALL, 'fall time', ' s', ' seconds'], [1, REST, 'resting level', '%', ' per cent']].forEach(function (c) {
          var stops = c[1];
          var r = slider(0, stops.length - 1, 1, stops.indexOf(set[c[0]]), 'Instrument ' + (i + 1) + ', ' + c[2]);
          var out = el('output', 'rew-val');
          r.style.setProperty('--rew-stops', stops.length - 1);
          function show() {
            out.textContent = set[c[0]] + c[3];
            r.setAttribute('aria-valuetext', set[c[0]] + c[4]);
            fillTrack(r);
          }
          r.addEventListener('input', function () {
            set[c[0]] = stops[+r.value];
            st.tried[st.sets.join()] = 1;
            show();
            render();
          });
          show();
          row.appendChild(el('span', 'rew-ctl', null, r, out));
        });
        controls.appendChild(row);
      });
    }

    function message(g) {
      var n = st.sets.length;
      var count = Object.keys(st.tried).length;
      if (g === null) {
        if (st.shown) return ['Identical. ', 'These are the hidden settings. The two curves are identical from start to end.'];
        return ['Identical. ', 'Your curve matches the grey curve from start to end. You tried ' + count + ' of ' + commas(combos(n)) + ' combinations.'];
      }
      if (n === 1) {
        if (g === 0) return ['Different from the start. ', 'The slope of the fall is wrong. Fall time and resting level set it together.'];
        return ['Identical for the first ' + (g === 1 ? 'second' : g + ' seconds') + '. ',
          'The slope is right, but the fall ends at the wrong time. A shorter fall to a higher level can have the same slope as a longer fall to a lower one.'];
      }
      var started = st.level.starts.filter(function (x) { return x <= g; }).length;
      var head = g === 0 ? 'Different from the start. ' : 'Identical for the first ' + (g === 1 ? 'second' : g + ' seconds') + '. ';
      if (started === 1) return [head, 'Only instrument 1 has started by then, so instrument 1 has a wrong setting.'];
      return [head, 'By then ' + started + ' instruments have started. The curve shows only their sum, so it does not say which one is wrong.'];
    }

    function render() {
      LEVELS.forEach(function (l, i) { levelBtns[i].setAttribute('aria-pressed', String(states[i] === st)); });
      var g = firstDifference(st.target, st.sets, st.level);
      var m = message(g);
      if (sStrong.textContent !== m[0] || sText.textContent !== m[1]) { sStrong.textContent = m[0]; sText.textContent = m[1]; }
      w.classList.toggle('rew-exact', g === null);
      tried.textContent = Object.keys(st.tried).length + ' of ' + commas(combos(st.sets.length)) + ' combinations tried';
      drawPlot(g);
    }

    function drawPlot(g) {
      if (!width) return;
      var L = st.level, n = st.sets.length;
      var H = plot.clientHeight, ml = 44, mr = 58, mt = 40, mb = 40;
      var x = function (t) { return ml + ((t + 0.25) / (L.end + 0.25)) * (width - ml - mr); };
      var y = function (v) { return H - mb - (v / (n * FULL)) * (H - mt - mb); };
      var fx = function (v) { return v.toFixed(1); };

      // The outline of a sum of sources from its first start to second `to`.
      function path(sets, starts, to) {
        var t0 = starts[0], d = 'M' + (starts === L.starts ? fx(x(-0.25)) + ' ' + fx(y(0)) + 'H' : '') + fx(x(t0)) + (starts === L.starts ? '' : ' ' + fx(y(0)));
        function to_(t, v) { d += 'L' + fx(x(t)) + ' ' + fx(y(v)); }
        for (var t = t0; t < to; t++) { to_(t, sum(sets, starts, t, t)); to_(t + 1, sum(sets, starts, t, t + 1)); }
        if (to < L.end) to_(to, sum(sets, starts, to, to));
        return d;
      }

      var svg = s('svg', { width: width, height: H, viewBox: '0 0 ' + width + ' ' + H, role: 'img', 'class': 'rew-svg' });
      svg.setAttribute('aria-label', 'Your curve and the target over ' + L.end + ' seconds. ' +
        (g === null ? 'They are identical.' : 'They first differ at ' + g + ' seconds.'));

      // Scale: heights on the left, seconds below.
      var marks = n === 1 ? [0, 20, 40, 60, 80, 100] : n === 2 ? [0, 100, 200] : [0, 100, 200, 300, 400];
      marks.forEach(function (p) {
        svg.appendChild(s('line', { x1: ml, x2: width - mr, y1: y(p * 3), y2: y(p * 3), 'class': p ? 'rew-grid' : 'rew-axis' }));
        svg.appendChild(s('text', { x: ml - 7, y: y(p * 3) + 4, 'text-anchor': 'end', 'class': 'rew-tick' }, p + '%'));
      });
      for (var t = 0; t <= L.end; t++)
        svg.appendChild(s('text', { x: x(t), y: H - mb + 17, 'text-anchor': 'middle', 'class': 'rew-tick' }, t));
      svg.appendChild(s('text', { x: x(L.end) + 9, y: H - mb + 17, 'class': 'rew-tick' }, 'seconds'));

      // Where each source starts.
      if (n > 1) {
        L.starts.forEach(function (t0, i) {
          svg.appendChild(s('path', { d: 'M' + fx(x(t0)) + ' ' + (H - mb) + 'v4', 'class': 'rew-axis' }));
          svg.appendChild(s('text', { x: x(t0), y: H - mb + 33, 'text-anchor': 'middle', 'class': 'rew-start' }, i + 1));
        });
        svg.appendChild(s('text', { x: x(L.starts[n - 1]) + 9, y: H - mb + 33, 'class': 'rew-tick' }, 'instrument starts'));
      }

      // The reader's own sources one by one, thin, under their sum.
      if (n > 1) st.sets.forEach(function (set, i) {
        svg.appendChild(s('path', { d: path([set], [L.starts[i]], L.end), 'class': 'rew-own' }));
      });

      if (n > 1) svg.appendChild(s('text', { x: x(L.end), y: y(0) - 5, 'text-anchor': 'end', 'class': 'rew-halo' }, 'thin lines: each of your instruments'));

      svg.appendChild(s('path', { d: path(st.target, L.starts, L.end), 'class': 'rew-target' }));
      var cut = g === null ? L.end : g;
      svg.appendChild(s('path', { d: path(st.sets, L.starts, L.end), 'class': 'rew-yours' }));
      if (cut > 0) svg.appendChild(s('path', { d: path(st.sets, L.starts, cut), 'class': 'rew-match' }));

      // The strip above: how far the two are identical.
      var by = 26;
      svg.appendChild(s('line', { x1: x(0), x2: x(L.end), y1: by, y2: by, 'class': 'rew-strip' }));
      if (cut > 0) {
        svg.appendChild(s('line', { x1: x(0), x2: x(cut), y1: by, y2: by, 'class': 'rew-strip-on' }));
        svg.appendChild(s('text', { x: x(0), y: by - 10, 'class': 'rew-lab rew-lab-on' }, g === null ? 'identical from start to end' : 'identical'));
      }
      if (g !== null) {
        var gx = x(g), gy = y(sum(st.target, L.starts, g, g));
        var before = cut > 0 && gx - x(0) < 62;        // "identical" would run into the marker's label
        var end = gx + 100 > width;
        svg.appendChild(s('line', { x1: gx, x2: gx, y1: by - 6, y2: H - mb, 'class': 'rew-mark' }));
        svg.appendChild(s('circle', { cx: gx, cy: gy, r: 5.5, 'class': 'rew-dot' }));
        svg.appendChild(s('text', { x: end ? gx - 6 : before ? Math.max(gx + 6, x(0) + 62) : gx + 6, y: by - 10, 'text-anchor': end ? 'end' : 'start', 'class': 'rew-lab rew-lab-mark' }, 'first difference'));
      }

      // Names at the right-hand ends.
      var ye = y(sum(st.sets, L.starts, L.end, L.end)), te = y(sum(st.target, L.starts, L.end, L.end)), lx = width - mr + 7;
      if (g === null) {
        svg.appendChild(s('text', { x: lx, y: te - 2, 'class': 'rew-lab' }, 'yours ='));
        svg.appendChild(s('text', { x: lx, y: te + 12, 'class': 'rew-lab rew-lab-target' }, 'target'));
      } else {
        var gap = 15, up = ye <= te, mid = (ye + te) / 2;
        if (Math.abs(ye - te) < gap) { ye = mid + (up ? -gap / 2 : gap / 2); te = mid + (up ? gap / 2 : -gap / 2); }
        svg.appendChild(s('text', { x: lx, y: ye + 4, 'class': 'rew-lab' }, 'yours'));
        svg.appendChild(s('text', { x: lx, y: te + 4, 'class': 'rew-lab rew-lab-target' }, 'target'));
      }
      plot.replaceChildren(svg);
    }

    buildControls();
    onWidth(plot, function (v) { width = v; render(); });
  }

  // Call back with the width of a node, now and whenever it changes.
  function onWidth(node, fn) {
    var last = 0;
    function go() { var v = Math.round(node.clientWidth); if (v && v !== last) { last = v; fn(v); } }
    go();
    if ('ResizeObserver' in window) new ResizeObserver(go).observe(node);
    else addEventListener('resize', go);
  }

  // ====================================================================
  // Figure 4: the trials over time
  // ====================================================================

  // First exact minutes, from reports/progress.json (see trials-data.json).
  var DATA = {"models":[{"name":"Claude Sonnet 5.6","trials":[{"id":"D2TaEnu","arm":"unaided","effort":"xhigh","passed":true,"end":107.17,"endMin":107,"limit":false,"stopped":false,"n":39,"files":{"solo":[["00_solo",3.92,4],["01_solo",3.92,4],["02_solo",3.92,4],["03_solo",3.92,4],["04_solo",4.01,4]],"duet":[["05_duet",6.75,7],["07_duet",6.75,7],["08_duet",6.75,7],["10_duet",6.75,7],["13_duet",6.75,7],["15_duet",6.75,7],["16_duet",6.75,7],["18_duet",6.75,7],["19_duet",6.75,7],["20_duet",6.75,7],["22_duet",6.75,7],["24_duet",6.75,7],["06_duet",27.27,27],["11_duet",27.27,27],["14_duet",27.27,27],["21_duet",27.27,27],["23_duet",27.27,27],["09_duet",45.95,46],["12_duet",45.95,46],["17_duet",89.95,90]],"full":[["38_full",44.22,44],["26_full",70.44,70],["29_full",70.87,71],["28_full",88.6,89],["25_full",88.65,89],["33_full",88.65,89],["34_full",88.65,89],["35_full",88.65,89],["30_full",92.16,92],["31_full",99.2,99],["27_full",100.26,100],["37_full",104.45,104],["36_full",105.4,105],["32_full",106.28,106]]}},{"id":"6Xim6By","arm":"unaided","effort":"xhigh","passed":true,"end":147.42,"endMin":147,"limit":false,"stopped":false,"n":39,"files":{"solo":[["00_solo",66.19,66],["01_solo",66.19,66],["02_solo",66.19,66],["03_solo",66.19,66],["04_solo",66.19,66]],"duet":[["05_duet",9.24,9],["06_duet",20.46,20],["08_duet",20.46,20],["11_duet",20.46,20],["14_duet",20.46,20],["18_duet",20.46,20],["07_duet",22.86,23],["13_duet",22.86,23],["19_duet",22.86,23],["21_duet",22.86,23],["09_duet",26.74,27],["10_duet",26.74,27],["12_duet",26.74,27],["15_duet",26.74,27],["17_duet",26.74,27],["20_duet",26.74,27],["23_duet",26.74,27],["24_duet",26.74,27],["16_duet",26.82,27],["22_duet",26.82,27]],"full":[["33_full",43.49,43],["38_full",43.49,43],["28_full",49.68,50],["31_full",49.68,50],["35_full",49.68,50],["30_full",103.35,103],["36_full",103.35,103],["26_full",126.14,126],["34_full",129.29,129],["29_full",131.03,131],["32_full",131.03,131],["37_full",135.45,135],["25_full",144.58,145],["27_full",144.58,145]]}},{"id":"AfKRf2y","arm":"unaided","effort":"high","passed":true,"end":150.42,"endMin":150,"limit":false,"stopped":false,"n":39,"files":{"solo":[["00_solo",14.82,15],["01_solo",14.82,15],["02_solo",14.82,15],["03_solo",14.82,15],["04_solo",34.01,34]],"duet":[["16_duet",7.65,8],["14_duet",11.87,12],["05_duet",14.82,15],["07_duet",14.82,15],["08_duet",14.82,15],["15_duet",16.53,17],["17_duet",16.53,17],["19_duet",16.53,17],["06_duet",30.09,30],["09_duet",30.09,30],["10_duet",30.09,30],["11_duet",30.09,30],["13_duet",30.09,30],["18_duet",31.8,32],["20_duet",31.8,32],["21_duet",31.8,32],["22_duet",31.8,32],["23_duet",31.8,32],["24_duet",31.8,32],["12_duet",34.84,35]],"full":[["25_full",68.88,69],["27_full",70.41,70],["26_full",84.97,85],["28_full",93.68,94],["30_full",96.96,97],["33_full",97.07,97],["31_full",105.86,106],["35_full",105.86,106],["29_full",106.05,106],["34_full",106.05,106],["38_full",110.81,111],["36_full",121.69,122],["37_full",142.78,143],["32_full",148.52,149]]}},{"id":"qwxA5uo","arm":"unaided","effort":"high","passed":false,"end":170.78,"endMin":171,"limit":false,"stopped":false,"n":38,"files":{"solo":[["00_solo",121.41,121],["01_solo",121.41,121],["02_solo",121.41,121],["03_solo",121.41,121],["04_solo",121.41,121]],"duet":[["06_duet",13.71,14],["11_duet",13.71,14],["14_duet",13.71,14],["12_duet",16.73,17],["24_duet",16.73,17],["05_duet",23.25,23],["08_duet",23.25,23],["09_duet",23.25,23],["10_duet",23.25,23],["13_duet",25.24,25],["20_duet",25.24,25],["23_duet",25.24,25],["07_duet",53.05,53],["19_duet",71.8,72],["21_duet",75.13,75],["22_duet",84.43,84],["15_duet",85.81,86],["18_duet",86.92,87],["16_duet",87.97,88],["17_duet",123.84,124]],"full":[["35_full",100.32,100],["28_full",105.2,105],["31_full",105.2,105],["26_full",118.25,118],["27_full",118.25,118],["33_full",119.68,120],["38_full",119.68,120],["30_full",121.47,121],["34_full",122.37,122],["36_full",127.6,128],["25_full",129.84,130],["29_full",150.69,151],["32_full",168.93,169]]}},{"id":"PvMzpVx","arm":"unaided","effort":"high","passed":false,"end":134.64,"endMin":135,"limit":false,"stopped":false,"n":30,"files":{"solo":[["00_solo",116.51,117],["02_solo",116.51,117],["03_solo",117.73,118],["04_solo",117.73,118],["01_solo",119.33,119]],"duet":[["16_duet",16.03,16],["07_duet",38.84,39],["08_duet",38.84,39],["11_duet",38.84,39],["14_duet",38.84,39],["19_duet",38.84,39],["05_duet",41.47,41],["09_duet",41.47,41],["12_duet",41.47,41],["15_duet",41.47,41],["17_duet",41.47,41],["06_duet",49.72,50],["10_duet",49.72,50],["13_duet",49.72,50],["18_duet",49.72,50],["20_duet",49.72,50],["22_duet",49.72,50],["23_duet",49.72,50],["24_duet",49.72,50],["21_duet",65.31,65]],"full":[["28_full",41.47,41],["30_full",49.72,50],["31_full",49.72,50],["36_full",79.45,79],["35_full",93.24,93]]}},{"id":"LAhoLqr","arm":"unaided","effort":"xhigh","passed":false,"end":109.95,"endMin":110,"limit":false,"stopped":false,"n":25,"files":{"solo":[["00_solo",9.77,10],["02_solo",9.77,10],["03_solo",9.77,10],["04_solo",10.97,11],["01_solo",11.27,11]],"duet":[["10_duet",9.77,10],["18_duet",9.77,10],["22_duet",9.77,10],["11_duet",11.27,11],["12_duet",11.27,11],["14_duet",11.27,11],["16_duet",11.27,11],["05_duet",12.38,12],["08_duet",15.11,15],["13_duet",15.11,15],["17_duet",15.11,15],["19_duet",15.11,15],["20_duet",15.11,15],["07_duet",18.32,18],["09_duet",18.32,18],["21_duet",18.32,18],["23_duet",18.32,18],["06_duet",19.61,20],["24_duet",20.2,20],["15_duet",26.07,26]],"full":[]}},{"id":"fjsZmVk","arm":"presets","effort":"high","passed":true,"end":16.67,"endMin":17,"limit":false,"stopped":false,"n":39,"files":{"solo":[["00_solo",2.48,2],["04_solo",2.48,2],["01_solo",2.66,3],["02_solo",2.66,3],["03_solo",2.66,3]],"duet":[["06_duet",2.66,3],["07_duet",2.66,3],["08_duet",2.66,3],["09_duet",2.66,3],["12_duet",2.66,3],["13_duet",2.66,3],["14_duet",2.66,3],["15_duet",2.66,3],["16_duet",2.66,3],["17_duet",2.66,3],["18_duet",2.66,3],["19_duet",2.66,3],["20_duet",2.66,3],["21_duet",2.66,3],["22_duet",2.66,3],["23_duet",2.66,3],["24_duet",2.66,3],["11_duet",6.49,6],["05_duet",6.94,7],["10_duet",6.94,7]],"full":[["31_full",2.66,3],["28_full",6.94,7],["29_full",6.94,7],["30_full",6.94,7],["33_full",6.94,7],["34_full",6.94,7],["35_full",6.94,7],["38_full",6.94,7],["36_full",11.37,11],["25_full",13.77,14],["26_full",13.77,14],["27_full",13.77,14],["32_full",13.77,14],["37_full",16.07,16]]}},{"id":"tR4fHmA","arm":"presets","effort":"xhigh","passed":true,"end":23.9,"endMin":24,"limit":false,"stopped":false,"n":39,"files":{"solo":[["00_solo",3.04,3],["01_solo",3.04,3],["02_solo",3.04,3],["03_solo",3.04,3],["04_solo",3.04,3]],"duet":[["05_duet",3.04,3],["06_duet",3.04,3],["07_duet",3.04,3],["08_duet",3.04,3],["10_duet",3.04,3],["11_duet",3.04,3],["12_duet",3.04,3],["13_duet",3.04,3],["14_duet",3.04,3],["15_duet",3.04,3],["16_duet",3.04,3],["17_duet",3.04,3],["18_duet",3.04,3],["20_duet",3.04,3],["22_duet",3.04,3],["23_duet",3.04,3],["24_duet",3.04,3],["09_duet",13.04,13],["21_duet",13.04,13],["19_duet",18.61,19]],"full":[["29_full",3.04,3],["33_full",4.75,5],["26_full",6.63,7],["27_full",6.63,7],["28_full",6.63,7],["30_full",6.63,7],["31_full",6.63,7],["35_full",6.63,7],["25_full",15.49,15],["34_full",15.49,15],["38_full",15.49,15],["32_full",21.21,21],["36_full",21.21,21],["37_full",21.21,21]]}},{"id":"8RKbAHt","arm":"presets","effort":"high","passed":true,"end":30.55,"endMin":31,"limit":false,"stopped":false,"n":39,"files":{"solo":[["00_solo",1.11,1],["01_solo",1.23,1],["03_solo",1.23,1],["04_solo",1.23,1],["02_solo",7.11,7]],"duet":[["05_duet",1.23,1],["16_duet",1.23,1],["20_duet",1.23,1],["08_duet",2.94,3],["10_duet",2.94,3],["13_duet",2.94,3],["17_duet",2.94,3],["22_duet",2.94,3],["11_duet",7.11,7],["14_duet",7.11,7],["15_duet",7.11,7],["18_duet",7.11,7],["07_duet",8.67,9],["09_duet",8.67,9],["21_duet",8.67,9],["23_duet",8.67,9],["24_duet",8.67,9],["19_duet",11.68,12],["06_duet",13.92,14],["12_duet",13.92,14]],"full":[["28_full",2.94,3],["31_full",2.94,3],["35_full",2.94,3],["26_full",21.28,21],["30_full",21.28,21],["34_full",21.28,21],["36_full",21.28,21],["25_full",23.0,23],["27_full",23.0,23],["29_full",23.0,23],["38_full",23.0,23],["32_full",28.3,28],["33_full",28.3,28],["37_full",28.91,29]]}},{"id":"gRKTMcr","arm":"presets","effort":"high","passed":true,"end":33.85,"endMin":34,"limit":false,"stopped":false,"n":39,"files":{"solo":[["04_solo",1.63,2],["00_solo",1.68,2],["01_solo",1.68,2],["03_solo",1.68,2],["02_solo",8.7,9]],"duet":[["05_duet",1.68,2],["06_duet",1.68,2],["07_duet",1.68,2],["08_duet",1.68,2],["10_duet",1.68,2],["11_duet",1.68,2],["12_duet",1.68,2],["13_duet",1.68,2],["14_duet",1.68,2],["16_duet",1.68,2],["17_duet",1.68,2],["18_duet",1.68,2],["20_duet",1.68,2],["22_duet",1.68,2],["23_duet",1.68,2],["24_duet",1.68,2],["09_duet",29.98,30],["19_duet",29.98,30],["21_duet",29.98,30],["15_duet",32.08,32]],"full":[["30_full",17.39,17],["31_full",17.39,17],["25_full",29.98,30],["28_full",29.98,30],["29_full",29.98,30],["32_full",29.98,30],["33_full",29.98,30],["34_full",29.98,30],["35_full",29.98,30],["36_full",29.98,30],["37_full",29.98,30],["38_full",29.98,30],["26_full",30.3,30],["27_full",31.88,32]]}},{"id":"yeoTFjz","arm":"presets","effort":"xhigh","passed":true,"end":39.32,"endMin":39,"limit":false,"stopped":false,"n":39,"files":{"solo":[["00_solo",0.9,1],["01_solo",0.9,1],["02_solo",0.9,1],["03_solo",0.9,1],["04_solo",0.9,1]],"duet":[["05_duet",9.95,10],["06_duet",9.95,10],["08_duet",9.95,10],["10_duet",9.95,10],["11_duet",9.95,10],["12_duet",9.95,10],["14_duet",9.95,10],["16_duet",9.95,10],["18_duet",9.95,10],["19_duet",9.95,10],["20_duet",9.95,10],["22_duet",9.95,10],["24_duet",9.95,10],["13_duet",11.12,11],["15_duet",11.12,11],["17_duet",11.12,11],["07_duet",13.52,14],["09_duet",13.52,14],["21_duet",13.52,14],["23_duet",13.52,14]],"full":[["26_full",11.12,11],["28_full",11.12,11],["34_full",11.12,11],["31_full",13.52,14],["33_full",13.52,14],["35_full",13.52,14],["36_full",13.52,14],["38_full",13.52,14],["25_full",24.43,24],["29_full",24.43,24],["30_full",24.43,24],["27_full",28.94,29],["37_full",28.94,29],["32_full",37.8,38]]}},{"id":"sNkSUm4","arm":"presets","effort":"xhigh","passed":true,"end":53.83,"endMin":54,"limit":false,"stopped":false,"n":39,"files":{"solo":[["00_solo",2.84,3],["01_solo",2.84,3],["03_solo",2.84,3],["04_solo",4.4,4],["02_solo",43.45,43]],"duet":[["05_duet",2.84,3],["15_duet",2.84,3],["16_duet",2.84,3],["18_duet",2.84,3],["06_duet",4.4,4],["08_duet",4.4,4],["10_duet",4.4,4],["11_duet",4.4,4],["12_duet",4.4,4],["13_duet",4.4,4],["14_duet",4.4,4],["17_duet",4.4,4],["20_duet",4.4,4],["22_duet",4.4,4],["24_duet",4.4,4],["19_duet",11.28,11],["09_duet",15.41,15],["23_duet",15.41,15],["07_duet",27.85,28],["21_duet",27.85,28]],"full":[["25_full",10.75,11],["26_full",13.03,13],["33_full",13.03,13],["34_full",13.03,13],["38_full",15.41,15],["27_full",18.84,19],["29_full",18.84,19],["28_full",27.85,28],["35_full",33.29,33],["30_full",35.77,36],["31_full",35.77,36],["36_full",41.64,42],["32_full",48.44,48],["37_full",51.2,51]]}}]},{"name":"Mistral 5 Flash","trials":[{"id":"gb8PyP4","arm":"unaided","effort":null,"passed":false,"end":170.12,"endMin":170,"limit":false,"stopped":false,"n":25,"files":{"solo":[["00_solo",14.88,15],["01_solo",14.88,15],["02_solo",14.88,15],["04_solo",14.88,15],["03_solo",15.03,15]],"duet":[["15_duet",29.13,29],["05_duet",36.03,36],["07_duet",44.06,44],["06_duet",44.7,45],["08_duet",46.66,47],["10_duet",47.97,48],["11_duet",51.55,52],["09_duet",54.87,55],["13_duet",57.02,57],["16_duet",57.02,57],["12_duet",57.87,58],["14_duet",63.0,63],["18_duet",64.72,65],["19_duet",64.72,65],["17_duet",65.39,65],["20_duet",65.39,65],["22_duet",66.73,67],["21_duet",70.63,71],["23_duet",71.2,71],["24_duet",78.92,79]],"full":[]}},{"id":"eEuUaZ9","arm":"unaided","effort":null,"passed":false,"end":121.48,"endMin":121,"limit":false,"stopped":false,"n":23,"files":{"solo":[["00_solo",5.04,5],["01_solo",5.55,6],["02_solo",5.55,6],["03_solo",5.55,6],["04_solo",55.05,55]],"duet":[["05_duet",12.83,13],["07_duet",33.57,34],["08_duet",34.87,35],["10_duet",40.82,41],["06_duet",55.79,56],["12_duet",57.32,57],["13_duet",61.72,62],["11_duet",66.1,66],["15_duet",66.1,66],["14_duet",66.82,67],["16_duet",66.82,67],["17_duet",73.89,74],["18_duet",73.89,74],["20_duet",74.46,74],["22_duet",81.75,82],["24_duet",88.88,89],["23_duet",109.94,110],["09_duet",116.81,117]],"full":[]}},{"id":"D3ow6fp","arm":"unaided","effort":null,"passed":false,"end":62.81,"endMin":63,"limit":true,"stopped":false,"n":19,"files":{"solo":[["00_solo",2.05,2],["03_solo",3.82,4],["01_solo",3.93,4],["02_solo",4.62,5],["04_solo",5.12,5]],"duet":[["09_duet",14.1,14],["05_duet",19.55,20],["11_duet",22.39,22],["16_duet",22.95,23],["20_duet",23.69,24],["08_duet",24.82,25],["10_duet",27.12,27],["18_duet",29.29,29],["22_duet",33.88,34],["15_duet",43.99,44],["06_duet",48.53,49],["13_duet",48.53,49],["17_duet",52.55,53],["24_duet",52.55,53]],"full":[]}},{"id":"YyhkJDt","arm":"presets","effort":null,"passed":false,"end":126.54,"endMin":127,"limit":false,"stopped":false,"n":29,"files":{"solo":[["00_solo",3.4,3],["01_solo",4.96,5],["02_solo",4.96,5],["03_solo",4.96,5],["04_solo",4.96,5]],"duet":[["05_duet",9.61,10],["06_duet",18.36,18],["07_duet",20.67,21],["14_duet",35.76,36],["21_duet",35.76,36],["23_duet",41.41,41],["08_duet",49.96,50],["09_duet",62.65,63],["10_duet",62.65,63],["11_duet",65.34,65],["13_duet",66.08,66],["15_duet",71.69,72],["16_duet",71.69,72],["12_duet",75.79,76],["17_duet",75.79,76],["18_duet",75.79,76],["19_duet",75.79,76],["20_duet",75.79,76],["22_duet",75.79,76],["24_duet",76.42,76]],"full":[["28_full",83.63,84],["31_full",84.02,84],["30_full",96.98,97],["35_full",108.53,109]]}},{"id":"BbDoedY","arm":"presets","effort":null,"passed":false,"end":115.43,"endMin":115,"limit":false,"stopped":false,"n":25,"files":{"solo":[["04_solo",1.08,1],["00_solo",1.38,1],["01_solo",1.58,2],["02_solo",1.58,2],["03_solo",1.58,2]],"duet":[["24_duet",7.36,7],["05_duet",10.39,10],["22_duet",11.97,12],["08_duet",16.17,16],["13_duet",16.17,16],["10_duet",19.98,20],["15_duet",19.98,20],["14_duet",23.17,23],["16_duet",24.13,24],["18_duet",35.89,36],["19_duet",35.89,36],["20_duet",35.89,36],["17_duet",40.8,41],["12_duet",52.9,53],["06_duet",57.39,57],["07_duet",63.9,64],["21_duet",63.9,64],["09_duet",67.62,68],["11_duet",67.62,68],["23_duet",67.62,68]],"full":[]}},{"id":"2Y7PPwu","arm":"presets","effort":null,"passed":false,"end":6.66,"endMin":7,"limit":false,"stopped":true,"n":0,"files":{"solo":[],"duet":[],"full":[]}}]},{"name":"Claude Sonnet 5.5","trials":[{"id":"664jhpd","arm":"unaided","effort":"xhigh","passed":false,"end":133.04,"endMin":133,"limit":false,"stopped":false,"n":21,"files":{"solo":[["00_solo",10.21,10],["01_solo",10.21,10],["03_solo",10.21,10],["02_solo",74.62,75],["04_solo",128.38,128]],"duet":[["16_duet",46.87,47],["20_duet",46.87,47],["08_duet",48.5,48],["10_duet",48.5,48],["14_duet",55.77,56],["05_duet",65.8,66],["06_duet",65.8,66],["11_duet",67.1,67],["07_duet",71.4,71],["15_duet",71.74,72],["22_duet",71.74,72],["24_duet",71.74,72],["19_duet",74.33,74],["13_duet",74.62,75],["17_duet",77.49,77],["18_duet",111.77,112]],"full":[]}},{"id":"dpGjgjK","arm":"unaided","effort":"xhigh","passed":false,"end":157.32,"endMin":157,"limit":false,"stopped":false,"n":20,"files":{"solo":[["00_solo",9.17,9],["01_solo",19.02,19],["02_solo",19.02,19],["03_solo",19.02,19]],"duet":[["05_duet",14.68,15],["16_duet",19.02,19],["12_duet",31.95,32],["07_duet",90.85,91],["14_duet",90.85,91],["08_duet",98.81,99],["15_duet",98.81,99],["06_duet",117.56,118],["24_duet",117.56,118],["20_duet",121.39,121],["10_duet",128.32,128],["13_duet",139.4,139],["22_duet",139.4,139],["09_duet",147.92,148],["21_duet",149.66,150],["23_duet",149.66,150]],"full":[]}},{"id":"6uqXtFL","arm":"unaided","effort":"xhigh","passed":false,"end":143.24,"endMin":143,"limit":false,"stopped":false,"n":17,"files":{"solo":[["01_solo",10.16,10],["02_solo",10.16,10],["03_solo",10.16,10],["00_solo",11.33,11],["04_solo",63.13,63]],"duet":[["10_duet",37.07,37],["20_duet",37.07,37],["05_duet",37.15,37],["13_duet",37.15,37],["19_duet",37.15,37],["08_duet",40.74,41],["12_duet",40.74,41],["15_duet",63.0,63],["16_duet",63.0,63],["22_duet",67.56,68],["24_duet",105.24,105],["07_duet",115.46,115]],"full":[]}},{"id":"L7hvG6X","arm":"unaided","effort":"xhigh","passed":false,"end":118.24,"endMin":118,"limit":false,"stopped":false,"n":16,"files":{"solo":[["00_solo",55.44,55],["01_solo",55.44,55],["02_solo",55.44,55],["03_solo",58.07,58],["04_solo",72.96,73]],"duet":[["05_duet",11.13,11],["08_duet",72.96,73],["12_duet",91.29,91],["13_duet",100.05,100],["15_duet",100.05,100],["16_duet",100.05,100],["19_duet",104.33,104],["18_duet",110.18,110],["11_duet",115.28,115],["17_duet",115.28,115],["20_duet",115.89,116]],"full":[]}},{"id":"KVG9zyE","arm":"unaided","effort":"xhigh","passed":false,"end":154.5,"endMin":154,"limit":false,"stopped":false,"n":15,"files":{"solo":[["03_solo",16.34,16],["04_solo",16.34,16],["00_solo",19.19,19],["01_solo",23.65,24],["02_solo",27.75,28]],"duet":[["05_duet",29.65,30],["08_duet",62.76,63],["10_duet",62.76,63],["06_duet",72.51,73],["12_duet",101.0,101],["07_duet",114.32,114],["14_duet",120.48,120],["16_duet",120.48,120],["11_duet",123.76,124],["20_duet",123.76,124]],"full":[]}},{"id":"bwrhZc6","arm":"unaided","effort":"xhigh","passed":false,"end":104.84,"endMin":105,"limit":false,"stopped":false,"n":11,"files":{"solo":[["01_solo",11.73,12],["03_solo",13.05,13],["02_solo",14.82,15],["04_solo",20.42,20],["00_solo",35.53,36]],"duet":[["05_duet",10.9,11],["13_duet",35.53,36],["20_duet",63.97,64],["08_duet",82.17,82],["10_duet",82.17,82],["16_duet",82.17,82]],"full":[]}},{"id":"sdTGmKM","arm":"presets","effort":"xhigh","passed":true,"end":74.0,"endMin":74,"limit":false,"stopped":false,"n":39,"files":{"solo":[["04_solo",3.85,4],["01_solo",6.08,6],["00_solo",7.13,7],["03_solo",12.25,12],["02_solo",12.48,12]],"duet":[["05_duet",12.94,13],["16_duet",12.94,13],["20_duet",12.94,13],["10_duet",14.02,14],["19_duet",14.02,14],["12_duet",14.89,15],["21_duet",16.98,17],["23_duet",18.22,18],["11_duet",18.51,19],["15_duet",21.36,21],["06_duet",23.56,24],["07_duet",23.56,24],["08_duet",23.56,24],["09_duet",23.56,24],["13_duet",23.56,24],["14_duet",23.56,24],["17_duet",23.56,24],["18_duet",23.56,24],["22_duet",23.56,24],["24_duet",43.86,44]],"full":[["28_full",23.56,24],["35_full",23.56,24],["31_full",24.89,25],["34_full",43.86,44],["38_full",52.66,53],["25_full",58.73,59],["26_full",59.92,60],["30_full",61.75,62],["27_full",63.46,63],["29_full",63.46,63],["33_full",63.46,63],["36_full",68.15,68],["32_full",70.49,70],["37_full",72.64,73]]}},{"id":"5vsDkdQ","arm":"presets","effort":"xhigh","passed":true,"end":89.18,"endMin":89,"limit":false,"stopped":false,"n":39,"files":{"solo":[["00_solo",1.41,1],["01_solo",1.49,1],["03_solo",1.49,1],["04_solo",1.49,1],["02_solo",3.77,4]],"duet":[["05_duet",8.3,8],["10_duet",8.3,8],["13_duet",8.3,8],["15_duet",8.3,8],["16_duet",8.3,8],["22_duet",8.3,8],["08_duet",9.37,9],["20_duet",9.37,9],["06_duet",19.32,19],["11_duet",24.2,24],["12_duet",28.11,28],["18_duet",28.11,28],["09_duet",29.66,30],["14_duet",29.66,30],["07_duet",36.29,36],["17_duet",36.29,36],["21_duet",36.29,36],["23_duet",36.29,36],["24_duet",36.29,36],["19_duet",87.26,87]],"full":[["30_full",41.27,41],["31_full",41.27,41],["35_full",41.27,41],["28_full",45.19,45],["34_full",45.19,45],["38_full",45.19,45],["33_full",56.26,56],["36_full",65.74,66],["26_full",68.15,68],["29_full",68.38,68],["37_full",68.38,68],["25_full",75.25,75],["32_full",75.25,75],["27_full",77.61,78]]}},{"id":"JSrCvTe","arm":"presets","effort":"xhigh","passed":false,"end":135.91,"endMin":136,"limit":false,"stopped":false,"n":32,"files":{"solo":[["00_solo",4.52,5],["04_solo",4.52,5],["01_solo",11.74,12],["02_solo",11.74,12],["03_solo",11.74,12]],"duet":[["08_duet",11.74,12],["10_duet",11.74,12],["13_duet",11.74,12],["15_duet",11.74,12],["19_duet",11.74,12],["20_duet",11.74,12],["18_duet",13.15,13],["22_duet",13.15,13],["17_duet",17.17,17],["05_duet",31.67,32],["06_duet",31.67,32],["11_duet",31.67,32],["14_duet",31.67,32],["16_duet",31.67,32],["24_duet",31.67,32],["12_duet",41.1,41],["07_duet",61.09,61],["21_duet",68.18,68],["23_duet",81.31,81],["09_duet",88.98,89]],"full":[["31_full",18.83,19],["36_full",18.83,19],["28_full",41.1,41],["35_full",41.1,41],["32_full",61.09,61],["30_full",108.58,109],["34_full",126.57,127]]}}]}],"key":"Each square is one file. It fills at the minute the file was first reproduced.","summary":{"unaided":"Ten duets were reproduced after 7 to 42 minutes (Sonnet 5.6), 44 to 67 (Mistral), 68 to 124 or never (Sonnet 5.5).","presets":"Ten duets were reproduced after 2 to 10 minutes (Sonnet 5.6), 36 to 66 or never (Mistral), 22 to 32 (Sonnet 5.5)."},"presetsNote":"In the third trial of Mistral 5 Flash, a command of the agent stopped the harness after 7 minutes, before any file was reproduced."};
  var BUDGET = 175, SECONDS = 12;
  var GROUPS = [['solo', 5], ['duet', 20], ['full', 14]];
  var GROUP_NAMES = { solo: 'solo', duet: 'duet', full: 'full mix' };

  function trialsOverTime(root) {
    var arm = 'unaided', minute = BUDGET, playing = false, last = 0, rows = []; // opens on the final state
    var w = el('div', 'rew-w rew-trials');

    // Arm toggle
    var arms = el('div', 'rew-arms');
    arms.setAttribute('role', 'group');
    arms.setAttribute('aria-label', 'Version of the task');
    var armBtns = [['unaided', 'Unaided'], ['presets', 'With presets']].map(function (a) {
      var b = button('rew-arm', a[1], function () { arm = a[0]; build(); });
      b.dataset.arm = a[0];
      arms.appendChild(b);
      return b;
    });

    // Clock
    var playBtn = button('rew-play', 'Play', function () { if (playing) stop(); else play(); });
    var restartBtn = button('', 'Restart', function () { minute = 0; play(); });
    var range = slider(0, BUDGET, 1, 0, 'Minute of the trial');
    range.classList.add('rew-clock-range');
    range.addEventListener('input', function () { stop(); minute = +range.value; paint(); });
    var clock = el('span', 'rew-clock');
    var clockN = el('strong');
    clock.appendChild(document.createTextNode('minute '));
    clock.appendChild(clockN);
    clock.appendChild(el('span', 'rew-only-wide', ' of ' + BUDGET));
    var top = el('div', 'rew-top', null, arms, restartBtn);
    var headBox = el('div', 'rew-headbox');
    // The clock and the column heads stay on screen while the rows pass under them.
    var pin = el('div', 'rew-pin', null, el('div', 'rew-clockbar', null, playBtn, range, clock), headBox);
    var sum = el('p', 'rew-sum');
    sum.setAttribute('role', 'status');

    var body = el('div', 'rew-body');
    var note = el('p', 'rew-note');
    var details = el('details', 'rew-details');
    details.appendChild(el('summary', '', 'Show the numbers as a table'));
    details.appendChild(el('p', 'rew-cap', 'Files reproduced in each group, and the minute at which the last of them was first reproduced.'));
    var tableBox = el('div', 'rew-tablebox');
    tableBox.tabIndex = 0;
    tableBox.setAttribute('role', 'region');
    tableBox.setAttribute('aria-label', 'Table of trials');
    details.appendChild(tableBox);
    var tip = el('div', 'rew-tip');
    tip.hidden = true;
    tip.setAttribute('aria-hidden', 'true');

    [top, el('div', 'rew-run', null, pin, body), sum, note, details, tip].forEach(function (n) { w.appendChild(n); });
    root.replaceChildren(w);

    // On narrow screens the site has its own bar at the top of the window: stay below it.
    function underSiteBar() {
      var s = document.querySelector('.toc-bar summary');
      w.style.setProperty('--rew-sticky', (s ? s.offsetHeight : 0) + 'px');
    }
    underSiteBar();
    addEventListener('resize', underSiteBar);

    function build() {
      armBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.arm === arm)); });
      rows = [];
      body.replaceChildren();
      tip.hidden = true;
      var head = el('div', 'rew-trial rew-trial-head');
      head.setAttribute('aria-hidden', 'true');
      head.appendChild(el('span', 'rew-name', 'trial'));
      var hs = el('span', 'rew-squares');
      GROUPS.forEach(function (g) {
        hs.appendChild(el('span', 'rew-group rew-group-' + g[0], g[1] + ' ' + GROUP_NAMES[g[0]] + (g[0] === 'full' ? 'es' : 's')));
      });
      head.appendChild(hs);
      head.appendChild(el('span', 'rew-count', 'of 39'));
      head.appendChild(el('span', 'rew-end', 'submitted'));
      headBox.replaceChildren(head);

      DATA.models.forEach(function (m) {
        var trials = m.trials.filter(function (t) { return t.arm === arm; });
        if (!trials.length) return;
        var passed = el('span', 'rew-passed');
        body.appendChild(el('div', 'rew-model', null, el('strong', '', m.name), passed));
        var list = el('div', 'rew-list');
        list.setAttribute('role', 'list');
        body.appendChild(list);
        var set = { node: passed, trials: trials, last: null };
        trials.forEach(function (t, i) {
          var row = el('div', 'rew-trial');
          row.setAttribute('role', 'listitem');
          var name = el('span', 'rew-name', null, el('span', 'rew-only-narrow', 'Trial '));
          name.appendChild(document.createTextNode(i + 1));
          var sq = el('span', 'rew-squares');
          sq.setAttribute('aria-hidden', 'true');
          var cells = [];
          GROUPS.forEach(function (g) {
            var box = el('span', 'rew-group rew-group-' + g[0]);
            for (var k = 0; k < g[1]; k++) {
              var f = t.files[g[0]][k];
              var c = el('i', 'rew-sq');
              c._tip = f || null;
              c._group = g[0];
              c._trial = t;
              cells.push([c, f ? f[1] : Infinity]);
              box.appendChild(c);
            }
            sq.appendChild(box);
          });
          var count = el('span', 'rew-count'), n = el('strong');
          count.appendChild(n);
          count.appendChild(el('span', 'rew-only-narrow', ' of 39'));
          var end = el('span', 'rew-end');
          if (t.passed) {
            end.appendChild(el('span', 'rew-yes', 'pass'));
            end.appendChild(document.createTextNode(', '));
          }
          if (t.limit || t.stopped) end.appendChild(document.createTextNode(t.limit ? 'call limit, ' : 'stopped, '));
          else end.appendChild(el('span', 'rew-only-narrow', 'submitted at '));
          end.appendChild(document.createTextNode(t.endMin + ' min'));
          [name, sq, count, end].forEach(function (x) { row.appendChild(x); });
          list.appendChild(row);
          rows.push({ row: row, cells: cells, n: n, end: end, t: t, shown: -1, over: null, set: set });
        });
      });

      note.textContent = arm === 'presets' ? DATA.presetsNote : '';
      buildTable();
      paint();
    }

    function buildTable() {
      var tb = el('table', 'rew-table'), hr = el('tr');
      ['Trial', 'Effort', 'Solos', 'Duets', 'Full mixes', 'Submitted', 'Passed'].forEach(function (h) {
        var th = el('th', '', h); th.scope = 'col'; hr.appendChild(th);
      });
      tb.appendChild(el('thead', '', null, hr));
      var bodyT = el('tbody');
      DATA.models.forEach(function (m) {
        m.trials.filter(function (t) { return t.arm === arm; }).forEach(function (t, i) {
          var tr = el('tr'), th = el('th', '', m.name.replace('Claude ', '') + ', trial ' + (i + 1));
          th.scope = 'row';
          tr.appendChild(th);
          tr.appendChild(el('td', '', t.effort || 'not set'));
          GROUPS.forEach(function (g) {
            var f = t.files[g[0]];
            tr.appendChild(el('td', '', f.length ? f.length + ' by ' + f[f.length - 1][2] + ' min' : '0'));
          });
          tr.appendChild(el('td', '', t.endMin + ' min' + (t.limit ? ' (call limit)' : t.stopped ? ' (stopped)' : '')));
          tr.appendChild(el('td', '', t.passed ? 'yes' : 'no'));
          bodyT.appendChild(tr);
        });
      });
      tb.appendChild(bodyT);
      tableBox.replaceChildren(tb);
    }

    function paint() {
      var now = Math.floor(minute), line = minute >= BUDGET ? DATA.summary[arm] : DATA.key;
      if (sum.textContent !== line) sum.textContent = line;
      clockN.textContent = now;
      range.value = now;
      range.setAttribute('aria-valuetext', 'minute ' + now + ' of ' + BUDGET);
      fillTrack(range);
      rows.forEach(function (r) {
        var over = minute >= r.t.end || minute >= BUDGET, n = 0;
        r.cells.forEach(function (c) { if (c[1] <= minute) n++; });
        if (n !== r.shown) {
          r.cells.forEach(function (c) { c[0].classList.toggle('rew-on', c[1] <= minute); });
          r.n.textContent = n;
          r.shown = n;
        }
        if (over !== r.over) { r.over = over; r.row.classList.toggle('rew-over', over); r.end.setAttribute('aria-hidden', String(!over)); }
      });
      var seen = [];
      rows.forEach(function (r) {
        if (seen.indexOf(r.set) >= 0) return;
        seen.push(r.set);
        var p = r.set.trials.filter(function (t) { return t.passed && minute >= t.end; }).length;
        var txt = p + ' of ' + r.set.trials.length + (minute >= BUDGET ? ' trials passed' : ' passed so far');
        if (txt !== r.set.last) { r.set.last = txt; r.set.node.textContent = txt; }
      });
    }

    function play() {
      if (minute >= BUDGET) minute = 0;
      playing = true;
      last = 0;
      playBtn.textContent = 'Pause';
      requestAnimationFrame(tick);
    }
    function stop() { playing = false; playBtn.textContent = 'Play'; }
    function tick(now) {
      if (!playing) return;
      if (last) minute = Math.min(BUDGET, minute + (Math.min(now - last, 100) / 1000) * (BUDGET / SECONDS));
      last = now;
      paint();
      if (minute >= BUDGET) stop();
      else requestAnimationFrame(tick);
    }

    // A square's file and minute, on hover or tap. The table holds the same facts for keyboard readers.
    body.addEventListener('pointerover', showTip);
    body.addEventListener('pointerdown', showTip);
    w.addEventListener('pointerleave', function () { tip.hidden = true; });
    function showTip(e) {
      var c = e.target;
      if (!c.classList || !c.classList.contains('rew-sq')) { tip.hidden = true; return; }
      var kind = GROUP_NAMES[c._group];
      if (c._tip && c._tip[1] <= minute) tip.textContent = c._tip[0] + ': reproduced at ' + c._tip[2] + ' min';
      else tip.textContent = minute >= c._trial.end ? kind + ': not reproduced in this trial' : kind + ': not reproduced yet';
      tip.hidden = false;
      var a = c.getBoundingClientRect(), b = w.getBoundingClientRect();
      var left = Math.max(0, Math.min(a.left - b.left + a.width / 2 - tip.offsetWidth / 2, b.width - tip.offsetWidth));
      tip.style.left = left + 'px';
      tip.style.top = a.top - b.top - tip.offsetHeight - 6 + 'px';
    }

    build();

    addEventListener('beforeprint', function () { stop(); minute = BUDGET; paint(); });
  }

  // ---------- Mount ----------

  function mount() {
    document.querySelectorAll('[data-widget="try-it"], [data-widget="trials"]').forEach(function (root) {
      if (root.dataset.rewMounted) return;
      root.dataset.rewMounted = '1';
      var kept = Array.prototype.slice.call(root.childNodes);
      try {
        (root.dataset.widget === 'try-it' ? tryIt : trialsOverTime)(root);
      } catch (err) {
        root.replaceChildren.apply(root, kept); // keep the static picture
        if (window.console) console.error(err);
      }
    });
  }
  mount();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);

})();
