/* Toother — scroll motion and small page behaviours. No dependencies. */
(function () {
  var doc = document, root = doc.documentElement;
  root.classList.add('js');
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var each = function (sel, fn) { Array.prototype.forEach.call(doc.querySelectorAll(sel), fn); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var store = {
    get: function (k) { try { return localStorage.getItem('toother:' + k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem('toother:' + k, v); } catch (e) {} }
  };

  /* 1. Reveal on scroll. */
  var show = function (el) { el.classList.add('is-in'); };
  if (reduce || !('IntersectionObserver' in window)) {
    each('.rv', show);
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { show(en.target); io.unobserve(en.target); } });
    }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
    each('.rv', function (el) { io.observe(el); });
  }

  /* 2. Scroll-linked variables on [data-scroll]: --e entered, --p position, --x left the top. */
  var tracked = [].slice.call(doc.querySelectorAll('[data-scroll]')), ticking = false;
  function update() {
    ticking = false;
    var vh = window.innerHeight, max = root.scrollHeight - vh;
    root.style.setProperty('--sp', max > 0 ? clamp(window.scrollY / max, 0, 1).toFixed(4) : 0);
    if (reduce) return;
    for (var i = 0; i < tracked.length; i++) {
      var el = tracked[i], r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) continue;
      el.style.setProperty('--e', clamp((vh - r.top) / (vh * 0.7), 0, 1).toFixed(3));
      el.style.setProperty('--p', clamp((r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2), -1, 1).toFixed(3));
      el.style.setProperty('--x', clamp(-r.top / r.height, 0, 1).toFixed(3));
    }
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  window.addEventListener('load', update);
  update();

  /* 3. Twinkling stars. */
  each('.stars', function (box) {
    var n = +box.getAttribute('data-n') || 24, seed = 11, top = +box.getAttribute('data-top') || 100;
    var rnd = function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    for (var i = 0; i < n; i++) {
      var s = doc.createElement('i');
      s.style.left = (rnd() * 100).toFixed(2) + '%';
      s.style.top = (rnd() * top).toFixed(2) + '%';
      s.style.setProperty('--t', (2.2 + rnd() * 3.5).toFixed(2) + 's');
      s.style.setProperty('--dl', (-rnd() * 4).toFixed(2) + 's');
      box.appendChild(s);
    }
  });

  /* 4. The 20-tooth chart. Remembered on this device only. */
  var TOOTH = 'M7 3C4.5 3 3 5 3 8c0 2.500.9 4.200 1.400 6.500C5 17.500 5.300 21 7 21c1.600 0 1.700-5 3-5h4c1.300 0 1.400 5 3 5 1.700 0 2-3.500 2.600-6.500C20.100 12.200 21 10.500 21 8c0-3-1.500-5-4-5-2 0-3 1-5 1S9 3 7 3z';
  each('[data-chart]', function (box) {
    var NS = 'http://www.w3.org/2000/svg';
    var svg = doc.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 400 330');
    svg.setAttribute('role', 'group');
    svg.setAttribute('aria-label', 'Chart of twenty baby teeth');
    var count = box.querySelector('[data-count]');
    var saved = (store.get('chart') || '').split('');
    var tally = function () {
      var n = svg.querySelectorAll('.lost').length;
      if (count) count.textContent = n;
      var s = '';
      Array.prototype.forEach.call(svg.querySelectorAll('.tooth'), function (t) { s += t.classList.contains('lost') ? '1' : '0'; });
      store.set('chart', s);
    };
    for (var i = 0; i < 20; i++) {
      var upper = i < 10, k = upper ? i : i - 10;
      var a = Math.PI * (0.06 + 0.88 * k / 9);
      var x = 200 - 165 * Math.cos(a), y = upper ? 160 - 135 * Math.sin(a) : 170 + 135 * Math.sin(a);
      var rot = (upper ? 1 : -1) * (90 - a * 180 / Math.PI) + (upper ? 180 : 0);
      var size = (k < 2 || k > 7) ? 1.55 : 1.25;
      var outer = doc.createElementNS(NS, 'g');
      outer.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + rot.toFixed(1) + ') scale(' + size + ') translate(-12 -12)');
      var g = doc.createElementNS(NS, 'g');
      g.setAttribute('class', 'tooth' + (saved[i] === '1' ? ' lost' : ''));
      g.setAttribute('tabindex', '0');
      g.setAttribute('role', 'button');
      g.setAttribute('aria-label', (upper ? 'Upper' : 'Lower') + ' tooth ' + (k + 1));
      var p = doc.createElementNS(NS, 'path');
      p.setAttribute('d', TOOTH);
      g.appendChild(p); outer.appendChild(g); svg.appendChild(outer);
      (function (g) {
        var flip = function () { g.classList.toggle('lost'); g.setAttribute('aria-pressed', g.classList.contains('lost')); tally(); };
        g.addEventListener('click', flip);
        g.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); flip(); } });
      })(g);
    }
    box.insertBefore(svg, box.firstChild);
    tally();
  });

  /* 5. Practice Edition demo: swap the dentist. */
  each('[data-swap]', function (box) {
    var img = box.querySelector('[data-swap-img]'), name = box.querySelectorAll('[data-swap-name]'),
        prac = box.querySelector('[data-swap-practice]'), btns = box.querySelectorAll('button[data-img]');
    Array.prototype.forEach.call(btns, function (b) {
      b.addEventListener('click', function () {
        Array.prototype.forEach.call(btns, function (o) { o.setAttribute('aria-pressed', o === b); });
        img.src = b.getAttribute('data-img');
        Array.prototype.forEach.call(name, function (n) { n.textContent = b.getAttribute('data-name'); });
        if (prac) prac.textContent = b.getAttribute('data-practice');
      });
    });
  });

  /* 6. Letter page. */
  each('[data-letter]', function (page) {
    var opts = page.querySelectorAll('[data-opt]'), panels = page.querySelectorAll('[data-panel]');
    Array.prototype.forEach.call(opts, function (b) {
      b.addEventListener('click', function () {
        Array.prototype.forEach.call(opts, function (o) { o.setAttribute('aria-pressed', o === b); });
        Array.prototype.forEach.call(panels, function (p) { p.hidden = p.getAttribute('data-panel') !== b.getAttribute('data-opt'); });
      });
    });
    var nameIn = page.querySelector('[data-name-in]');
    if (nameIn) nameIn.addEventListener('input', function () {
      var v = nameIn.value.trim() || 'friend';
      Array.prototype.forEach.call(page.querySelectorAll('[data-name-out]'), function (o) { o.textContent = v; });
    });
    var hand = page.querySelector('[data-hand]');
    if (hand) hand.addEventListener('click', function () {
      var l = page.querySelector('.letter'); l.classList.toggle('tiny-hand');
      hand.textContent = l.classList.contains('tiny-hand') ? 'Back to full size' : 'Copy it by hand';
    });
  });

  /* 7. Forms are not connected yet. Say so plainly. */
  each('form[data-signup]', function (form) {
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var msg = form.querySelector('.form-msg');
      if (msg) msg.textContent = 'This form is not connected yet. Nothing was sent.';
    });
  });
  each('[data-print]', function (b) { b.addEventListener('click', function () { window.print(); }); });
})();
