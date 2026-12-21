/* Merch colour picker. Each card's swatches are a radio group: click, or arrow keys to move and pick. The garment image
   crossfades to the new colour (instant with reduced motion), and the address keeps the choice (?d=design&s=style&c=colour)
   so a link opens on the same piece and colour. The notify form posts to Web3Forms, like the other forms on the site.
   Same-origin, no libraries. */
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cards = Array.prototype.slice.call(document.querySelectorAll('.merch-card'));

  function pick(card, sw, opts) {
    opts = opts || {};
    var sws = Array.prototype.slice.call(card.querySelectorAll('.sw'));
    sws.forEach(function (o) {
      var on = o === sw;
      o.setAttribute('aria-checked', String(on));
      o.tabIndex = on ? 0 : -1;
    });
    var s = card.getAttribute('data-s'), c = sw.getAttribute('data-c'), name = sw.getAttribute('aria-label');
    var img = card.querySelector('img'), source = card.querySelector('source');
    var title = card.querySelector('h3').textContent;
    var base = 'Imagery/merch/' + s + '-' + c;
    var w = img.getAttribute('width');
    function swap() {
      source.srcset = base + '-480.webp ' + (w === '800' ? 480 : 360) + 'w, ' + base + '-800.webp ' + w + 'w';
      img.src = base + '-800.jpg';
      img.alt = title + ' in ' + name.toLowerCase();
    }
    if (reduce || opts.instant) { swap(); }
    else {
      img.classList.add('fading');
      setTimeout(function () {
        swap();
        var done = function () { img.classList.remove('fading'); };
        if (img.complete) requestAnimationFrame(done); else { img.addEventListener('load', done, { once: true }); img.addEventListener('error', done, { once: true }); }
      }, 160);
    }
    var label = card.querySelector('.sw-name');
    label.firstChild.nodeValue = name;
    if (opts.url !== false && window.history && history.replaceState) {
      try {
        var u = new URL(location.href);
        u.searchParams.set('d', card.getAttribute('data-d'));
        u.searchParams.set('s', s);
        u.searchParams.set('c', c);
        history.replaceState(null, '', u.pathname + u.search + u.hash);
      } catch (e) {}
    }
  }

  cards.forEach(function (card) {
    var sws = Array.prototype.slice.call(card.querySelectorAll('.sw'));
    sws.forEach(function (sw, i) {
      sw.addEventListener('click', function () { pick(card, sw); });
      sw.addEventListener('keydown', function (e) {
        var k = e.key, n = null;
        if (k === 'ArrowRight' || k === 'ArrowDown') n = sws[(i + 1) % sws.length];
        else if (k === 'ArrowLeft' || k === 'ArrowUp') n = sws[(i - 1 + sws.length) % sws.length];
        else if (k === 'Home') n = sws[0];
        else if (k === 'End') n = sws[sws.length - 1];
        if (!n) return;
        e.preventDefault();
        pick(card, n);
        n.focus();
      });
    });
  });

  // Open on the piece and colour in the address.
  var q = new URLSearchParams(location.search), qs = q.get('s'), qc = q.get('c');
  if (qs && qc) {
    var card = document.getElementById(qs);
    var sw = card && card.querySelector('.sw[data-c="' + qc.replace(/[^a-z-]/g, '') + '"]');
    if (sw) { pick(card, sw, { instant: true, url: false }); card.scrollIntoView({ block: 'center' }); }
  }

  // Notify form.
  var form = document.querySelector('.merch-form');
  if (form) {
    var status = form.querySelector('.form-status');
    var show = function (msg, cls) { status.hidden = false; status.textContent = msg; status.className = 'form-status form-msg ' + cls; };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = form.querySelector('button[type=submit]'), label = btn.textContent;
      btn.disabled = true; btn.textContent = 'Sending…';
      fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
        .then(function (r) { if (r.ok) { form.reset(); show('Got it. One email when it can be ordered.', 'ok'); } else show('That didn’t send. Email c.mcdaniel.tx@outlook.com instead.', 'err'); })
        .catch(function () { show('Network trouble. Email c.mcdaniel.tx@outlook.com instead.', 'err'); })
        .then(function () { btn.disabled = false; btn.textContent = label; });
    });
  }
})();
