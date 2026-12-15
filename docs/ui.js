/* Site effects on anime.js. Every effect is skipped under prefers-reduced-motion. */
(function () {
  'use strict';
  var A = window.anime;
  if (!A) return;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var el = function (t, a) {
    var e = document.createElementNS(NS, t);
    Object.keys(a || {}).forEach(function (k) { e.setAttribute(k, a[k]); });
    return e;
  };

  /* numbers count up when they scroll into view */
  function ticks() {
    $$('[data-to]').forEach(function (n) {
      var to = +n.dataset.to;
      if (reduce) { n.textContent = to; return; }
      n.textContent = 0;
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          io.disconnect();
          var o = { v: 0 };
          A.animate(o, { v: to, duration: 1400, ease: 'outExpo', onUpdate: function () { n.textContent = Math.round(o.v); } });
        });
      }, { threshold: 0.6 });
      io.observe(n);
    });
  }

  /* beams: a gradient travels along each step of the reconcile path */
  function beams() {
    var host = $('#beams');
    if (!host) return;
    var svg = el('svg', { viewBox: '0 0 960 255', class: 'ui-beams', role: 'img',
      'aria-label': 'A WebApp is checked by the XRD schema, rendered by the Composition pipeline into a Deployment and a Service, and readiness is copied back to the WebApp.' });
    var defs = el('defs');
    svg.appendChild(defs);
    var line = function (d, i, stroke) {
      svg.appendChild(el('path', { d: d, fill: 'none', stroke: 'currentColor', 'stroke-opacity': 0.18, 'stroke-width': 2, 'stroke-linecap': 'round' }));
      var g = el('linearGradient', { id: 'bm' + i, gradientUnits: 'userSpaceOnUse', x1: 0, x2: 160, y1: 0, y2: 0 });
      [['0', 0], ['.5', 1], ['1', 0]].forEach(function (s) {
        g.appendChild(el('stop', { offset: s[0], 'stop-color': stroke, 'stop-opacity': s[1] }));
      });
      defs.appendChild(g);
      svg.appendChild(el('path', { d: d, fill: 'none', stroke: 'url(#bm' + i + ')', 'stroke-width': 3, 'stroke-linecap': 'round' }));
      return g;
    };
    var beam = [];
    var xs = [100, 330, 560, 860];
    beam.push([line('M165 90 H265', 0, '#06b6d4'), 165, 265]);
    beam.push([line('M395 90 H495', 1, '#06b6d4'), 395, 495]);
    beam.push([line('M625 90 C690 90 710 55 770 55', 2, '#10b981'), 625, 770]);
    beam.push([line('M625 90 C690 90 710 125 770 125', 3, '#10b981'), 625, 770]);
    beam.push([line('M860 153 C860 235 100 235 100 118', 4, '#8b5cf6'), 100, 860]);
    var node = function (x, y, w, t, s, cls) {
      var g = el('g', { class: 'ui-node ' + (cls || ''), transform: 'translate(' + x + ' ' + y + ')' });
      g.appendChild(el('rect', { x: -w / 2, y: -28, width: w, height: 56, rx: 14 }));
      var a = el('text', { y: -4, 'text-anchor': 'middle' }); a.textContent = t;
      var b = el('text', { y: 14, 'text-anchor': 'middle', class: 'sm' }); b.textContent = s;
      g.appendChild(a); g.appendChild(b); svg.appendChild(g); return g;
    };
    var n = [
      node(100, 90, 130, 'WebApp', 'image, port, replicas'),
      node(330, 90, 130, 'XRD', 'schema, max 5'),
      node(560, 90, 130, 'Composition', 'go-templating'),
      node(860, 55, 130, 'Deployment', 'ready at count'),
      node(860, 125, 130, 'Service', 'ready on create')
    ];
    var back = el('text', { x: 480, y: 240, 'text-anchor': 'middle', class: 'ui-cap' });
    back.textContent = 'status.availableReplicas copied back up to the WebApp';
    svg.appendChild(back);
    host.appendChild(svg);
    if (reduce) return;
    beam.forEach(function (b, i) {
      A.animate(b[0], { x1: [b[1] - 160, b[2]], x2: [b[1], b[2] + 160], duration: 2200, delay: i * 450, loop: true, loopDelay: 900, ease: 'inOutSine' });
    });
    A.animate(n.map(function (g) { return $('rect', g); }), { strokeOpacity: [0.35, 1], duration: 900, delay: A.stagger(120), ease: 'outQuad' });
  }

  /* replay of what test.sh asserts, as a small state machine. Not a live cluster. */
  function replay() {
    var root = $('#replay');
    if (!root) return;
    var out = {
      app: $('[data-k=app]', root), dep: $('[data-k=dep]', root), svc: $('[data-k=svc]', root), log: $('.rp-log', root)
    };
    var st = { reps: 2 };
    var set = function (k, txt, cls) {
      var e = out[k]; e.querySelector('b').textContent = txt; e.className = 'rp-pill ' + (cls || 'ok');
      if (!reduce) A.animate(e, { scale: [0.94, 1], duration: 450, ease: 'outBack' });
    };
    var log = function (m, bad) {
      var li = document.createElement('li'); li.textContent = m; if (bad) li.className = 'bad';
      out.log.insertBefore(li, out.log.firstChild);
      while (out.log.children.length > 4) out.log.removeChild(out.log.lastChild);
      if (!reduce) A.animate(li, { opacity: [0, 1], translateY: [-8, 0], duration: 400, ease: 'outQuad' });
    };
    var timers = [];
    var later = function (f, ms) { timers.push(setTimeout(f, reduce ? 0 : ms)); };
    var actions = {
      scale3: function () { st.reps = 3; set('dep', '3 replicas', 'ok'); log('patch replicas to 3: Deployment scales to 3'); },
      scale9: function () { log('patch replicas to 9: rejected by the XRD schema (maximum is 5)', true); set('app', 'rejected', 'bad'); later(function () { set('app', 'Ready', 'ok'); }, 900); },
      svc: function () {
        set('svc', 'deleted', 'bad'); log('delete the Service by hand', true);
        later(function () { set('svc', 'recreating', 'warn'); }, 700);
        later(function () { set('svc', 'port 80', 'ok'); log('Crossplane recreated the Service'); }, 1500);
      },
      del: function () {
        set('app', 'deleting', 'warn'); log('delete the WebApp');
        later(function () { set('dep', 'garbage collected', 'bad'); set('svc', 'garbage collected', 'bad'); }, 800);
      },
      reset: function () {
        timers.forEach(clearTimeout); timers = []; st.reps = 2;
        set('app', 'Ready', 'ok'); set('dep', '2 replicas', 'ok'); set('svc', 'port 80', 'ok');
        out.log.innerHTML = ''; log('apply examples/webapp.yaml: Ready, 2 replicas, Service on port 80');
      }
    };
    $$('button[data-do]', root).forEach(function (b) {
      b.addEventListener('click', function () { actions[b.dataset.do](); });
    });
    actions.reset();
  }

  /* spotlight: a radial glow follows the pointer */
  function spotlight() {
    if (reduce) return;
    $$('.card').forEach(function (c) {
      c.classList.add('ui-spot');
      c.addEventListener('pointermove', function (e) {
        var r = c.getBoundingClientRect();
        c.style.setProperty('--mx', e.clientX - r.left + 'px');
        c.style.setProperty('--my', e.clientY - r.top + 'px');
      });
    });
  }

  function progress() {
    if (reduce) return;
    var bar = document.createElement('div'); bar.className = 'ui-progress'; bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);
    var t = false;
    var f = function () { var m = document.documentElement.scrollHeight - innerHeight; bar.style.transform = 'scaleX(' + (m > 0 ? Math.min(1, scrollY / m) : 0) + ')'; t = false; };
    addEventListener('scroll', function () { if (!t) { t = true; requestAnimationFrame(f); } }, { passive: true });
    f();
  }

  function reveal() {
    if (reduce) return;
    var els = $$('main section > h2, main .card, .ui-beams-wrap, .ui-ticks, #replay');
    els.forEach(function (e) { e.style.opacity = 0; });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        A.animate(e.target, { opacity: [0, 1], translateY: [30, 0], duration: 800, ease: 'outExpo' });
      });
    }, { threshold: 0.1 });
    els.forEach(function (e) { io.observe(e); });
  }

  beams(); ticks(); replay(); spotlight(); progress(); reveal();
})();
