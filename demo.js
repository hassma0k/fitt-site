/* A staged replay of the app's flow: paste a job, see the match, ask "Why this line?".
   The person, the job, the scores and the CV lines are the sample from the app's own store pictures.
   Nothing is analysed here and nothing is typed, stored or sent. */
(function () {
  'use strict';
  var box = document.querySelector('.fd');
  if (!box) return;
  var T = JSON.parse(box.querySelector('script').textContent);
  var STILL = matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window);
  var $ = function (s) { return box.querySelector(s); }, all = function (s) { return [].slice.call(box.querySelectorAll(s)); };
  var steps = all('.fd-steps button'), panes = all('.fd-pane'), lines = all('.fd-lines button'), marks = all('.fd-job mark'), bars = all('.fd-bar');
  var btn = $('.fd-btn'), live = $('[role=status]'), src = $('.fd-src'), score = $('.fd-score span'), fit = $('.fd-fit');
  var paste = $('.fd-paste'), job = $('.fd-text'), tap1 = paste.querySelector('.fd-tap'), tap2 = lines[0].querySelector('.fd-tap');
  var clamp = function (v) { return Math.min(1, Math.max(0, v)); };
  var arrive = function (p) { return 1 - Math.pow(1 - p, 3); }, move = function (p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(2 - 2 * p, 3) / 2; };
  var span = function (a, d) { return clamp((ms - a) / d); };
  var tap = function (el, at) { var p = span(at, 480); el.style.opacity = p > 0 && p < 1 ? Math.min(1, p * 4, (1 - p) * 4) : 0; el.style.transform = 'scale(' + (1.6 - 0.6 * arrive(clamp(p * 2))) + ')'; };
  /* where each step starts; every picture is a function of the time */
  var AT = [0, 2700, 5700], PASTED = 800, SHEET = 6900, END = 9400;
  var ms = END, sel = 0, stop = END;

  function draw() {
    var k = ms >= AT[2] ? 2 : ms >= AT[1] ? 1 : 0;
    panes.forEach(function (p, i) {
      p.classList.toggle('on', i === k); p.setAttribute('aria-hidden', i !== k);
      if (i === k) { var q = i && ms < END ? arrive(span(AT[i], 480)) : 1; p.style.opacity = q; p.style.transform = q < 1 ? 'translateY(' + (1 - q) * 18 + 'px)' : 'none'; } else p.style.opacity = '';
    });
    steps.forEach(function (s, i) { s.setAttribute('aria-pressed', i === k); });
    if (k === 0) {
      paste.style.visibility = ms < PASTED ? '' : 'hidden'; tap(tap1, 300);
      var a = arrive(span(PASTED, 480)); job.style.opacity = a; job.style.visibility = a ? '' : 'hidden'; job.style.transform = 'translateY(' + (1 - a) * 14 + 'px)';
      marks.forEach(function (m, i) { m.style.setProperty('--u', 100 * move(span(1250 + i * 300, 420)) + '%'); });
    } else if (k === 1) {
      bars.forEach(function (b, i) { var v = Math.round(T.bars[i] * move(span(AT[1] + 200 + i * 100, 640))); b.style.setProperty('--v', v / 100); b.querySelector('b').textContent = v; });
      score.textContent = Math.round(82 * move(span(AT[1] + 200, 900)));
      fit.style.opacity = span(AT[1] + 1100, 300);
    } else {
      tap(tap2, SHEET - 500);
      var open = ms >= SHEET, y = open ? arrive(span(SHEET, 480)) : 0;
      lines.forEach(function (l, i) { l.setAttribute('aria-pressed', open && i === sel); });
      src.style.transform = 'translateY(' + (1 - y) * 112 + '%)'; src.style.visibility = open ? '' : 'hidden';
    }
  }
  function source(i) { sel = i; $('.fd-src p').textContent = T.src[i][0]; $('.fd-src small').textContent = T.src[i][1]; }

  /* ---- plays once, about 9 seconds, then rests on the CV line and its source */
  var auto = !STILL, mode = STILL ? 'end' : 'wait', raf = 0, last = 0, seen = false, arm = 0, glowed = false, opened = false;
  function put(m) { mode = m; var i = m === 'end' ? 'again' : m === 'pause' ? 'play' : 'pause'; btn.dataset.i = i; btn.setAttribute('aria-label', T.btn[i]); }
  function first() { auto = true; stop = END; box.classList.remove('ask'); source(0); ms = 0; draw(); }
  function rest() {
    auto = false; ms = END; draw(); put('end'); box.classList.add('ask');
    if (!glowed) { glowed = true; var c = document.querySelector('.first .duo a'); if (document.documentElement.classList.contains('is-android')) c = document.querySelector('.first .duo .an'); c.classList.add('glow'); setTimeout(function () { c.classList.remove('glow'); }, 900); }
  }
  function frame(now) {
    raf = 0;
    if (mode === 'pause' || mode === 'wait' || !seen || document.hidden) return;
    ms += last ? Math.min(60, now - last) : 0; last = now;
    if (auto && ms >= END) return rest();
    if (ms >= stop) { ms = stop; draw(); return; }
    draw(); raf = requestAnimationFrame(frame);
  }
  function wake() { last = 0; if (!raf) raf = requestAnimationFrame(frame); }
  /* the visitor takes over: play only the part that was asked for */
  function go(from, to) { clearTimeout(arm); auto = false; opened = true; box.classList.remove('ask'); put('end'); stop = to; ms = STILL ? to : from; draw(); seen = true; if (!STILL) wake(); }
  steps.forEach(function (s, i) { s.addEventListener('click', function () { if (i === 2) source(0); go(i ? AT[i] : PASTED, i === 2 ? END : AT[i + 1] - 1); }); });
  paste.querySelector('button').addEventListener('click', function () { go(PASTED, AT[1] - 1); steps[0].focus({ preventScroll: true }); });
  lines.forEach(function (l, i) { l.addEventListener('click', function () { source(i); go(SHEET, END); live.textContent = T.label + ': ' + T.src[i].join('. '); }); });
  btn.addEventListener('click', function () {
    if (mode === 'end') { first(); put('play'); wake(); }
    else if (mode === 'pause') { put('play'); wake(); }
    else { clearTimeout(arm); if (!opened) first(); opened = true; put('pause'); }
  });
  document.addEventListener('visibilitychange', wake);
  if (STILL) btn.hidden = true;
  else {
    put('wait');
    /* a card that only peeks over the edge keeps its finished picture; the replay opens when it is in view */
    new IntersectionObserver(function (es) {
      var r = es[es.length - 1].intersectionRatio;
      seen = r > 0.1; clearTimeout(arm);
      if (mode !== 'wait') return wake();
      if (!opened && (r >= 0.55 || !r)) { opened = true; first(); }
      if (r >= 0.55) arm = setTimeout(function () { if (!opened) first(); opened = true; put('play'); wake(); }, 400);
    }, { threshold: [0, 0.1, 0.55, 0.9] }).observe($('.fd-stage'));
  }
  box.classList.add('ready');
})();
