/* Hemant Prasad — site behaviour.
   Everything here is progressive enhancement: the page is fully readable
   with JavaScript disabled. */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── current year ──────────────────────────────────────── */
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ── theme toggle ──────────────────────────────────────── */
  var toggle = document.getElementById('themeToggle');

  function currentTheme() {
    var set = root.getAttribute('data-theme');
    if (set === 'light' || set === 'dark') return set;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  if (toggle) {
    toggle.addEventListener('click', function () {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) {}
      window.dispatchEvent(new CustomEvent('themechange'));
    });
  }

  /* ── sticky nav border ─────────────────────────────────── */
  var nav = document.getElementById('nav');
  if (nav) {
    var onScroll = function () { nav.classList.toggle('is-stuck', window.scrollY > 8); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ── scrollspy ───────────────────────────────────────────
     Position-based rather than IntersectionObserver: entry
     ordering is nondeterministic when a fast scroll crosses
     several section boundaries in one callback.               */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav__links a'));
  if (navLinks.length) {
    var spied = [];
    navLinks.forEach(function (link) {
      var el = document.getElementById(link.getAttribute('href').slice(1));
      if (el) spied.push({ el: el, link: link });
    });

    var spyTick = false;
    var updateSpy = function () {
      spyTick = false;
      var line = window.innerHeight * 0.35;
      var active = null;

      for (var i = 0; i < spied.length; i++) {
        var r = spied[i].el.getBoundingClientRect();
        if (r.top <= line && r.bottom > line) active = spied[i];
      }
      // At the very bottom nothing can reach the line — pin the last section.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        active = spied[spied.length - 1];
      }

      navLinks.forEach(function (l) { l.classList.remove('is-active'); });
      if (active) active.link.classList.add('is-active');
    };

    updateSpy();
    window.addEventListener('scroll', function () {
      if (spyTick) return;
      spyTick = true;
      setTimeout(updateSpy, 60);
    }, { passive: true });
    window.addEventListener('resize', updateSpy, { passive: true });
  }

  /* ── reveal on scroll ──────────────────────────────────── */
  if (!reduceMotion && 'IntersectionObserver' in window) {
    var targets = document.querySelectorAll(
      '.section__head, .prose, .edu__item, .card, .pub, .timeline li, .skills__group, .contact__list li, .stats > div'
    );

    var reveal = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var delay = Number(el.dataset.revealDelay || 0);
        setTimeout(function () { el.classList.add('is-in'); }, delay);
        obs.unobserve(el);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });

    // Group siblings so each row staggers rather than the whole page at once.
    var groupCounts = {};
    Array.prototype.forEach.call(targets, function (el) {
      var key = el.parentNode ? (el.parentNode.className || 'x') : 'x';
      groupCounts[key] = (groupCounts[key] || 0) + 1;
      el.dataset.revealDelay = String(Math.min((groupCounts[key] - 1) * 70, 350));
      el.classList.add('reveal');
      reveal.observe(el);
    });
  }

  /* ── hero event display ────────────────────────────────────
     A slow, low-contrast nod to a detector event: a vertex fires,
     tracks curve outward, everything fades. Purely decorative.     */
  var canvas = document.getElementById('eventCanvas');
  if (!canvas || !canvas.getContext) return;

  var ctx = canvas.getContext('2d');
  var W = 0, H = 0, dpr = 1;
  var events = [];
  var rafId = null;
  var lastSpawn = 0;
  var visible = true;
  var trackRGB = [79, 214, 230];

  function readColor() {
    var raw = getComputedStyle(root).getPropertyValue('--track');
    var nums = raw.match(/[\d.]+/g);
    if (nums && nums.length >= 3) {
      trackRGB = [parseFloat(nums[0]), parseFloat(nums[1]), parseFloat(nums[2])];
    }
  }

  function stroke(alpha) {
    return 'rgba(' + trackRGB[0] + ',' + trackRGB[1] + ',' + trackRGB[2] + ',' + alpha.toFixed(3) + ')';
  }

  function resize() {
    var rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = rect.width;
    H = rect.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function makeEvent() {
    var x = W * (0.12 + Math.random() * 0.76);
    var y = H * (0.14 + Math.random() * 0.72);
    var n = 3 + Math.floor(Math.random() * 5);
    var base = Math.random() * Math.PI * 2;
    var tracks = [];

    for (var i = 0; i < n; i++) {
      tracks.push({
        angle: base + (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.7,
        curve: (Math.random() - 0.5) * 0.010,   // rad per px — gentle bend
        speed: 0.9 + Math.random() * 2.4,       // px per frame
        max: 90 + Math.random() * 260,
        width: 0.9 + Math.random() * 1.1,
        pts: null
      });
    }
    return { x: x, y: y, tracks: tracks, age: 0, life: 300 + Math.random() * 120 };
  }

  function polyline(ev, tr, len) {
    // Sample the curved trajectory from the vertex out to arc-length `len`.
    var step = 5;
    var pts = [[ev.x, ev.y]];
    var px = ev.x, py = ev.y, a = tr.angle;
    for (var s = step; s <= len; s += step) {
      a += tr.curve * step;
      px += Math.cos(a) * step;
      py += Math.sin(a) * step;
      pts.push([px, py]);
    }
    return pts;
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    for (var e = 0; e < events.length; e++) {
      var ev = events[e];
      var t = ev.age / ev.life;                       // 0 → 1 over the event's life
      var fade = t < 0.18 ? t / 0.18 : (1 - t) / 0.82; // fade in, then out
      fade = Math.max(0, Math.min(1, fade));

      for (var i = 0; i < ev.tracks.length; i++) {
        var tr = ev.tracks[i];
        var len = Math.min(tr.max, ev.age * tr.speed);
        if (len < 6) continue;

        var pts = polyline(ev, tr, len);
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (var p = 1; p < pts.length; p++) ctx.lineTo(pts[p][0], pts[p][1]);
        ctx.strokeStyle = stroke(0.62 * fade);
        ctx.lineWidth = tr.width;
        ctx.lineCap = 'round';
        ctx.stroke();

        // bright head of the track
        var head = pts[pts.length - 1];
        ctx.beginPath();
        ctx.arc(head[0], head[1], tr.width * 1.3, 0, Math.PI * 2);
        ctx.fillStyle = stroke(0.75 * fade);
        ctx.fill();
      }

      // interaction vertex
      ctx.beginPath();
      ctx.arc(ev.x, ev.y, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = stroke(0.85 * fade);
      ctx.fill();
    }
  }

  function frame(now) {
    rafId = null;
    if (!visible) return;

    if (now - lastSpawn > 2200 && events.length < 3) {
      events.push(makeEvent());
      lastSpawn = now;
    }

    for (var i = events.length - 1; i >= 0; i--) {
      events[i].age += 1;
      if (events[i].age > events[i].life) events.splice(i, 1);
    }

    draw();
    rafId = requestAnimationFrame(frame);
  }

  function start() {
    if (rafId === null && visible && !reduceMotion) rafId = requestAnimationFrame(frame);
  }
  function stop() {
    if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
  }

  readColor();
  resize();

  if (reduceMotion) {
    // One static frame — same idea, no movement.
    for (var k = 0; k < 3; k++) {
      var ev = makeEvent();
      ev.age = ev.life * 0.5;
      events.push(ev);
    }
    draw();
  } else {
    start();
  }

  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      resize();
      if (reduceMotion) draw();
    }, 180);
  }, { passive: true });

  document.addEventListener('visibilitychange', function () {
    visible = !document.hidden;
    if (visible) { lastSpawn = performance.now(); start(); } else { stop(); }
  });

  // Stop burning cycles once the hero scrolls away.
  if ('IntersectionObserver' in window && !reduceMotion) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting && !document.hidden;
      if (visible) { lastSpawn = performance.now(); start(); } else { stop(); }
    }, { threshold: 0 }).observe(canvas);
  }

  window.addEventListener('themechange', function () {
    readColor();
    if (reduceMotion) draw();
  });
})();
