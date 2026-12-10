/* The 5th LISA Sprint. Vanilla JS, no dependencies.
   1. Sections fade in as they scroll into view.
   2. The nav bar turns solid past the top, marks the section in view, and collapses to a menu on phones.
   3. The hero canvas draws a binary, its gravitational waves, and the LISA constellation. */
(function () {
  'use strict';

  var REDUCE = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. reveal on scroll (first, so content can never stay hidden if later code fails) ---------- */
  var revealed = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window) {
    var reveal = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); reveal.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    revealed.forEach(function (el) { reveal.observe(el); });
  } else {
    revealed.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- 2. navigation ---------- */
  var nav = document.getElementById('nav');
  var links = document.getElementById('links');
  var menu = document.getElementById('menu');

  function setSolid() { nav.classList.toggle('solid', window.scrollY > 40 || links.classList.contains('open')); }
  function setMenu(open) {
    links.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', open ? 'true' : 'false');
    setSolid();
  }
  window.addEventListener('scroll', setSolid, { passive: true });
  setSolid();
  menu.addEventListener('click', function () { setMenu(!links.classList.contains('open')); });
  links.addEventListener('click', function (e) { if (e.target.tagName === 'A') setMenu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && links.classList.contains('open')) { setMenu(false); menu.focus(); }
  });

  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.querySelectorAll('a').forEach(function (a) {
          a.classList.toggle('current', a.getAttribute('href') === '#' + e.target.id);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    // The hero is watched too: it matches no link, so nothing is marked at the top of the page.
    document.querySelectorAll('.hero, section.block').forEach(function (s) { spy.observe(s); });
  }

  /* ---------- 3. hero scene ---------- */
  var TAU = 2 * Math.PI, DEG = Math.PI / 180;

  /* One length scale and one speed of light for the whole scene. Lengths are in layout units u
     (the hero width on wide screens); times are in seconds of real time. */
  var R_LISA = 0.092;                    // circumradius of the LISA triangle
  var ARM = Math.sqrt(3) * R_LISA;       // arm length, standing for 2.5e9 m
  var ARM_S = 8.34;                      // light-travel time along one arm: 2.5e9 m / c
  var WAVE_S = 6;                        // gravitational-wave period shown
  var LAMBDA = ARM * WAVE_S / ARM_S;     // wavelength, so that waves and laser light share one speed c

  /* LISA: three spacecraft at the corners of an equilateral triangle, linked by lasers.
     The triangle rotates in its own plane and is drawn 60 degrees from face-on.
     - One turn takes 150 s here; the real constellation cartwheels once per year.
     - Bright dots cross an arm in 8.34 s, the light-travel time over 2.5e9 m. LISA's lasers are
       continuous; the dots are only a device for showing that travel time. */
  function drawLISA(ctx, cx, cy, R, t, s, gain) {
    var tilt = Math.cos(60 * DEG), roll = -16 * DEG, cr = Math.cos(roll), sr = Math.sin(roll);
    var spin = TAU * t / 150 + 0.9;
    function proj(a) {
      var x = R * Math.cos(a), y = R * Math.sin(a) * tilt;
      return [cx + x * cr - y * sr, cy + x * sr + y * cr];
    }
    var i, k, p, g;
    ctx.save();
    ctx.lineCap = 'round';

    ctx.beginPath();                                   // faint guide: the circle the spacecraft ride on
    for (i = 0; i <= 120; i++) { p = proj(TAU * i / 120); if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }
    ctx.strokeStyle = 'rgba(255,255,255,0.13)'; ctx.lineWidth = Math.max(1, s);
    ctx.setLineDash([2 * s, 7 * s]); ctx.stroke(); ctx.setLineDash([]);

    var P = [proj(spin), proj(spin + TAU / 3), proj(spin + 2 * TAU / 3)];
    for (k = 0; k < 3; k++) {                          // laser links
      var a = P[k], b = P[(k + 1) % 3];
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
      ctx.shadowColor = 'rgba(255,90,66,0.9)'; ctx.shadowBlur = 14 * s;
      ctx.strokeStyle = 'rgba(255,128,104,' + (0.78 * gain).toFixed(3) + ')';
      ctx.lineWidth = Math.max(1.1, 1.5 * s); ctx.stroke();
    }
    ctx.shadowBlur = 0;

    var rp = Math.max(6, 10 * s);                      // light-travel dots, both directions on each arm
    for (k = 0; k < 3; k++) {
      for (var dir = 0; dir < 2; dir++) {
        var from = P[k], to = P[(k + 1) % 3];
        var f = (t / ARM_S + k / 3 + dir * 0.5) % 1; if (dir) f = 1 - f;
        var x = from[0] + (to[0] - from[0]) * f, y = from[1] + (to[1] - from[1]) * f;
        var edge = Math.min(1, Math.min(f, 1 - f) / 0.06);        // fade at the spacecraft
        g = ctx.createRadialGradient(x, y, 0, x, y, rp);
        g.addColorStop(0, 'rgba(255,240,232,' + (0.95 * edge).toFixed(3) + ')');
        g.addColorStop(0.28, 'rgba(255,150,125,' + (0.5 * edge).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(255,110,90,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rp, 0, TAU); ctx.fill();
      }
    }
    for (k = 0; k < 3; k++) {                          // spacecraft
      p = P[k];
      var rh = Math.max(9, 15 * s);
      g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], rh);
      g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p[0], p[1], rh, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p[0], p[1], Math.max(2.4, 3.6 * s), 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  /* Source, waves, detector (schematic, not to scale).
     A circular binary with orbital angular frequency Omega radiates at twice its orbital frequency.
     Seen from within the orbital plane the wave is linearly polarized (the cross polarization vanishes
     there). Along e_phi, the in-plane direction transverse to propagation, the strain is
         h = (A / r) cos(2 Omega (t - r/c) - 2 phi),     A = 2 G mu a^2 Omega^2 / c^4,
     for reduced mass mu and separation a, with the opposite sign along the orbit normal.
     The lines drawn are the crests of h, where the stretch along e_phi is greatest:
         phi(r) = Omega t - pi r / lambda + pi k,     k = 0, 1.
     This is a two-armed spiral that turns with the binary and moves outward at c. Successive turns are
     one wavelength lambda = pi c / Omega apart, and the troughs lie midway between them.
     The two bodies orbit at the same Omega, and the orbital plane is drawn inclined by 58 degrees.
     Line opacity falls as r^(-1/2), gentler than the true 1/r amplitude, so the outer turns stay visible. */
  function scene(ctx, W, H, t) {
    var portrait = W < 0.85 * H;
    var u = portrait ? W * 1.9 : W;                    // layout unit
    var s = u / 1600;
    var sx = (portrait ? 0.2 : 0.135) * W, sy = (portrait ? 0.15 : 0.2) * H;     // the binary
    var cx = (portrait ? 0.68 : 0.775) * W, cy = (portrait ? 0.3 : 0.2) * H;     // LISA
    var cosi = Math.cos(58 * DEG);
    var Omega = Math.PI / WAVE_S;                      // orbital period is twice the wave period
    var lam = LAMBDA * u;
    var fadeTop = (portrait ? 0.27 : 0.3) * H, fadeSpan = (portrait ? 0.17 : 0.2) * H;
    var rIn = 0.022 * u, rOut = 1.05 * u;
    var chord = 8 * s;                                 // target segment length, so the curve looks smooth
    var k, r, x, y;

    ctx.save();
    ctx.lineCap = 'butt'; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(1, 1.15 * s);
    for (k = 0; k < 2; k++) {
      var px = 0, py = 0, has = false, open = false, count = 0;
      r = rIn;
      while (r <= rOut) {
        var phi = Omega * t - Math.PI * r / lam + Math.PI * k;
        x = sx + r * Math.cos(phi); y = sy + r * Math.sin(phi) * cosi;
        if (has) {
          var near = Math.min(1, (r - rIn) / (0.05 * u));
          var fall = Math.sqrt(0.1 * u / Math.max(r, 0.1 * u));                    // r^(-1/2) beyond 0.1 u
          var far = 1 - Math.min(1, Math.max(0, (r - 0.8 * u) / (0.25 * u)));
          var sky = 1 - Math.min(1, Math.max(0, (y - fadeTop) / fadeSpan));        // fade toward the skyline
          var alpha = 0.55 * near * fall * far * sky;
          if (alpha > 0.004 && y > -20 && x > -20 && x < W + 20) {
            if (!open) {                               // short runs, so opacity can vary along the curve
              ctx.beginPath(); ctx.moveTo(px, py);
              ctx.strokeStyle = 'rgba(196,220,255,' + alpha.toFixed(3) + ')';
              open = true; count = 0;
            }
            ctx.lineTo(x, y);
            if (++count >= 6) { ctx.stroke(); open = false; }
          } else if (open) { ctx.stroke(); open = false; }
        }
        px = x; py = y; has = true;
        // Arc length along the spiral is dr * sqrt(1 + (pi r / lambda)^2): step so each chord is ~`chord` long.
        var wind = Math.PI * r / lam;
        r += Math.max(0.2, chord / Math.sqrt(1 + wind * wind));
      }
      if (open) ctx.stroke();
    }
    var rb = 0.0085 * u, rg = Math.max(6, 9 * s);      // the two bodies
    for (k = 0; k < 2; k++) {
      var a = Omega * t + Math.PI * k;
      x = sx + rb * Math.cos(a); y = sy + rb * Math.sin(a) * cosi;
      var g = ctx.createRadialGradient(x, y, 0, x, y, rg);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(200,222,255,0.5)'); g.addColorStop(1, 'rgba(200,222,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rg, 0, TAU); ctx.fill();
    }
    ctx.restore();

    /* The laser links brighten as each crest crosses the center of the constellation. This is a
       visual cue only: a gravitational wave changes the light-travel time along the arms, not the laser power. */
    var dx = cx - sx, dy = (cy - sy) / cosi, rc = Math.sqrt(dx * dx + dy * dy), phic = Math.atan2(dy, dx);
    var cue = 0.5 + 0.5 * Math.cos(2 * (phic - Omega * t + Math.PI * rc / lam));
    drawLISA(ctx, cx, cy, R_LISA * u, t, s * 0.85, 0.55 + 0.45 * cue);
  }

  try {
    var hero = document.querySelector('.hero');
    var canvas = hero && hero.querySelector('canvas.fx');
    var ctx = canvas && canvas.getContext && canvas.getContext('2d');
    var toggle = document.getElementById('motion');
    if (ctx) {
      var W = 0, H = 0, visible = true, running = false, paused = false;
      var clock = 0, last = null;                      // scene time advances only while the scene is running
      var STILL = 20;                                  // the frame shown when motion is reduced

      var paint = function () {
        ctx.clearRect(0, 0, W, H);
        scene(ctx, W, H, REDUCE ? STILL : clock);
      };
      var loop = function (now) {
        if (last !== null) clock += Math.min(0.1, (now - last) / 1000);
        last = now;
        paint();
        if (visible && !document.hidden && !REDUCE && !paused) window.requestAnimationFrame(loop);
        else { running = false; last = null; }
      };
      var start = function () {
        if (running || REDUCE || paused) return;
        running = true; window.requestAnimationFrame(loop);
      };
      var resize = function () {
        var rect = hero.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = rect.width; H = rect.height;
        canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        paint();
      };

      if ('ResizeObserver' in window) new ResizeObserver(resize).observe(hero);
      else window.addEventListener('resize', resize);
      resize();
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
          visible = entries[entries.length - 1].isIntersecting;   // the latest report wins
          if (visible) start();
        }, { threshold: 0.02 }).observe(hero);
      }
      document.addEventListener('visibilitychange', function () { if (!document.hidden && visible) start(); });

      if (toggle) {
        if (REDUCE) toggle.hidden = true;              // nothing is moving, so there is nothing to pause
        toggle.addEventListener('click', function () {
          paused = !paused;
          toggle.textContent = paused ? 'Play animation' : 'Pause animation';
          hero.classList.toggle('paused', paused);
          if (!paused) start();
        });
      }
      start();
    } else if (toggle) {
      toggle.hidden = true;
    }
  } catch (err) {
    /* The scene is decoration: if it cannot be drawn, the photo and text stand on their own. */
  }
})();
