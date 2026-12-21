/* Faint tail-lights drifting toward a vanishing point, behind .atmos grounds (direction A).
   ~60 points, device pixel ratio capped at 1.5, paused when the tab is hidden or the ground is off screen.
   No canvas below 640 px or with Save-Data on; with reduced motion one still frame is drawn and nothing loops.
   Same-origin, no libraries, sends nothing anywhere. */
(function () {
  'use strict';
  var grounds = Array.prototype.slice.call(document.querySelectorAll('.atmos[data-lights]'));
  if (!grounds.length || !window.requestAnimationFrame) return;
  var mq = function (q) { return !!(window.matchMedia && window.matchMedia(q).matches); };
  if (mq('(max-width: 640px)')) return;
  var conn = navigator.connection || {};
  var saveData = !!conn.saveData;
  var still = mq('(prefers-reduced-motion: reduce)') || saveData;

  grounds.forEach(function (ground) {
    var canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    ground.appendChild(canvas);
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var w = 0, h = 0, vx = 0, vy = 0;
    var N = 60, pts = [];
    var rand = function (a, b) { return a + Math.random() * (b - a); };

    // a light starts somewhere along the near (bottom) edge and travels toward the vanishing point, fading as it goes
    var spawn = function (p, anywhere) {
      p.sx = rand(-0.25, 1.25) * w;
      p.sy = h * rand(0.92, 1.12);
      p.t = anywhere ? Math.random() : 0;
      p.speed = rand(0.012, 0.03); // share of the trip per second
      p.warm = Math.random() < 0.55; // amber running lights, else red tail-lights
      p.size = rand(0.9, 2.1);
      p.pair = Math.random() < 0.5;
      return p;
    };
    var resize = function () {
      var r = ground.getBoundingClientRect();
      w = Math.max(1, r.width); h = Math.max(1, r.height);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      vx = w * 0.5; vy = h * 0.6;
    };
    resize();
    for (var i = 0; i < N; i++) pts.push(spawn({}, true));

    var draw = function () {
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        var e = 1 - Math.pow(1 - p.t, 2.2); // ease: fast near, slow far
        var x = p.sx + (vx - p.sx) * e;
        var y = p.sy + (vy - p.sy) * e;
        var k = 1 - e; // nearness
        var a = Math.min(1, p.t * 6) * (0.08 + 0.32 * k) ;
        var r = p.size * (0.35 + 1.4 * k);
        var col = p.warm ? '255,176,72' : '255,78,64';
        ctx.fillStyle = 'rgba(' + col + ',' + a.toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
        if (p.pair) { ctx.beginPath(); ctx.arc(x + r * 3.2, y, r, 0, 6.2832); ctx.fill(); }
        // a soft halo for the nearest lights
        if (k > 0.6) {
          ctx.fillStyle = 'rgba(' + col + ',' + (a * 0.12).toFixed(3) + ')';
          ctx.beginPath(); ctx.arc(x, y, r * 5, 0, 6.2832); ctx.fill();
        }
      }
    };

    if (still) { draw(); window.addEventListener('resize', function () { resize(); draw(); }); return; }

    var visible = true, onScreen = true, raf = 0, last = 0;
    var frame = function (now) {
      raf = 0;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        p.t += p.speed * dt;
        if (p.t >= 1) spawn(p, false);
      }
      draw();
      loop();
    };
    var loop = function () { if (!raf && visible && onScreen) raf = window.requestAnimationFrame(frame); };
    var halt = function () { if (raf) { window.cancelAnimationFrame(raf); raf = 0; } last = 0; };

    document.addEventListener('visibilitychange', function () { visible = !document.hidden; if (visible) loop(); else halt(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (en) { onScreen = en.isIntersecting; if (onScreen) loop(); else halt(); });
      }, { threshold: 0 }).observe(ground);
    }
    var t = 0;
    window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(function () { resize(); draw(); }, 150); });
    loop();
  });
})();
