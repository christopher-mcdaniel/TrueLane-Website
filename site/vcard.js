/* The home page verdict card: drag the check (or use the arrow keys on the offer slider) to try another offer.
   Every figure and the verdict are worked out again on the spot from the card's own sample load (data-miles, data-floor,
   data-market). The bands follow the app's lib/domain/marketVerdict.ts: below the floor is a hard red; above it the load is
   read against the market. "At market" runs from the market to 10% over it, with a fixed 20% strong-caution line. One
   difference from the app, for this page only: any offer under the market says "Below market" straight away.
   No network, no storage, no libraries. Without this script the card simply stays as written in the page. */
(function () {
  'use strict';
  var card = document.querySelector('[data-vcard]');
  if (!card) return;

  var MILES = Number(card.getAttribute('data-miles'));
  var FLOOR = Number(card.getAttribute('data-floor'));
  var MARKET = Number(card.getAttribute('data-market'));
  var bar = card.querySelector('.vcard-bar');
  var input = card.querySelector('.vb-range');
  var knob = card.querySelector('.vb-load');
  var payBar = card.querySelector('.vb-pay');
  var out = {};
  Array.prototype.forEach.call(card.querySelectorAll('[data-o]'), function (el) { out[el.getAttribute('data-o')] = el; });

  // Where things sit on the bar (percent). The loss zone is drawn generously; above the floor the scale is linear.
  var FLOOR_AT = 40.5;
  var MIN_RATE = Number(input.min) / MILES;
  var PER_DOLLAR = (80 - FLOOR_AT) / (Number(card.getAttribute('data-pay')) / MILES - FLOOR); // the page's starting offer sits at 80%
  var BAND = 0.1, STRONG = 0.2, EPS = 1e-9;

  function pos(rate) {
    if (rate <= FLOOR) return Math.max(0, FLOOR_AT * (rate - MIN_RATE) / (FLOOR - MIN_RATE));
    return Math.min(100, FLOOR_AT + (rate - FLOOR) * PER_DOLLAR);
  }
  function rateAt(p) {
    if (p <= FLOOR_AT) return MIN_RATE + (p / FLOOR_AT) * (FLOOR - MIN_RATE);
    return FLOOR + (p - FLOOR_AT) / PER_DOLLAR;
  }
  function money(n, cents) {
    return '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 });
  }
  function signed(n, cents) { return (n < 0 ? '−' : '+') + money(n, cents); }

  var ICON = {
    check: 'M5 12.5l4.5 4.5L19 7.5',
    bang: 'M12 6.5v7M12 17.2v.3',
    cross: 'M7 7l10 10M17 7L7 17'
  };
  var BANDS = {
    above: { label: 'Accept', tone: 'good', icon: 'check' },
    at: { label: 'At market', tone: 'even', icon: 'check' },
    under: { label: 'Below market', tone: 'warn', icon: 'bang' },
    negotiate: { label: 'Negotiate up', tone: 'warn', icon: 'bang' },
    strong: { label: 'Strong caution', tone: 'bad', icon: 'bang' },
    below: { label: 'Below your cost', tone: 'bad', icon: 'cross' }
  };

  function render(pay) {
    var rate = pay / MILES;
    var rate2 = Math.floor(rate * 100 + 1e-9) / 100; // cents cut, not rounded, as the app shows it
    var marginMi = Math.round((rate2 - FLOOR) * 100) / 100;
    var tripCost = FLOOR * MILES;
    var left = pay - tripCost;
    var marketPay = MARKET * MILES;
    var vsPct = (rate - MARKET) / MARKET;
    var vsDollars = pay - marketPay;

    var band;
    if (rate < FLOOR - EPS) band = 'below';
    else if (vsPct > BAND + EPS) band = 'above';
    else if (vsPct >= -EPS) band = 'at';
    else if (vsPct >= -BAND - EPS) band = 'under';
    else if (vsPct >= -STRONG - EPS) band = 'negotiate';
    else band = 'strong';
    var b = BANDS[band];

    card.setAttribute('data-tone', b.tone);
    out.verdict.textContent = b.label;
    out.icon.setAttribute('d', ICON[b.icon]);
    out['knob-icon'].setAttribute('d', ICON[b.icon]);
    out.rate.textContent = money(rate2, true);
    out.rate2.textContent = money(rate2, true);
    out.pay.textContent = money(pay, true);
    out['all-in'].textContent = money(rate2, true) + '/mi';
    out.margin.textContent = signed(marginMi, true) + '/mi';
    out.left.textContent = signed(Math.round(left));
    out.vs.textContent = (vsPct < 0 ? '−' : '+') + Math.abs(vsPct * 100).toFixed(1) + '% (' + signed(Math.round(vsDollars)) + ')';
    out['m-all'].textContent = money(pay) + ' ÷ ' + MILES + ' mi = ' + money(rate2, true) + '/mi';
    out['m-left'].textContent = money(pay) + ' − ' + money(Math.round(tripCost)) + ' = ' + (left < 0 ? '−' : '') + money(Math.round(left));

    // under $0.05/mi is the app's thin margin (marketVerdict.ts): profitable, but only just
    var clears = marginMi < 0.05
      ? 'Barely clears your cost, ' + money(Math.round(left)) + ' on this trip, '
      : 'Clears your cost by ' + money(marginMi, true) + '/mi, ' + money(Math.round(left)) + ' on this trip, ';
    var under = vsPct > -0.01 ? 'just' : Math.abs(Math.round(vsPct * 100)) + '%';
    out.lede.textContent =
      band === 'below' ? 'Loses ' + money(marginMi, true) + '/mi under break-even, ' + money(Math.round(left)) + ' on this trip.'
      : band === 'above' ? clears + 'and pays above the market.'
      : band === 'at' ? clears + 'and pays about what the market does.'
      : band === 'negotiate' ? clears + 'but pays ' + under + ' under the market. Ask for more.'
      : clears + 'but pays ' + under + ' under the market.';

    var p = pos(rate);
    knob.style.left = p + '%';
    if (p >= FLOOR_AT) { payBar.style.left = FLOOR_AT + '%'; payBar.style.width = (p - FLOOR_AT) + '%'; }
    else { payBar.style.left = p + '%'; payBar.style.width = (FLOOR_AT - p) + '%'; }
    input.setAttribute('aria-valuetext', money(pay) + ', ' + money(rate2, true) + ' a mile: ' + b.label);
  }

  function setFromPointer(e) {
    var r = bar.getBoundingClientRect();
    var p = Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100));
    var pay = Math.round((rateAt(p) * MILES) / 5) * 5;
    pay = Math.max(Number(input.min), Math.min(Number(input.max), pay));
    input.value = String(pay);
    render(pay);
  }

  var dragging = false;
  bar.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    dragging = true;
    bar.setPointerCapture(e.pointerId);
    card.classList.add('is-dragging', 'was-moved');
    setFromPointer(e);
    input.focus({ preventScroll: true });
  });
  bar.addEventListener('pointermove', function (e) { if (dragging) setFromPointer(e); });
  function stop() { dragging = false; card.classList.remove('is-dragging'); }
  bar.addEventListener('pointerup', stop);
  bar.addEventListener('pointercancel', stop);
  input.addEventListener('input', function () { card.classList.add('was-moved'); render(Number(input.value)); });

  input.hidden = false;
  card.classList.add('is-live');
  out.hint.hidden = false;
  render(Number(input.value));
})();
