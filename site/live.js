/* TrueLane progressive enhancements:
   1. Live EIA diesel index with visible as-of date ([data-diesel] via /api/live)
   2. FMCSA carrier lookup on consulting.html (#lookup via /api/live)
   3. Interactive 6-tab Desk stage on desk.html ([data-stages])
   4. Core Desk fleet calculator matching plans.ts (#trucks + [data-desk-billing])
   5. Driver App Quick Margin Check + CPM estimator with calm validation (#quick)
   6. Pricing audience tab switcher with ?plan= & ?c= preservation ([data-pricing-tabs])
   7. Build.html operational integrations category filter & search ([data-int-filter])
   8. Full-size screenshot lightbox (.shot-frame) & sticky nav dropdown outside-click
*/
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var money = function (n, cents) {
    var v = Math.abs(n).toLocaleString('en-US', {
      minimumFractionDigits: cents ? 2 : 0,
      maximumFractionDigits: cents ? 2 : 0
    });
    return (n < 0 ? '-$' : '$') + v;
  };
  var $all = function (sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  };

  // ---- 0. Accessible nav dropdown outside-click / Escape + mobile nav toggle
  var dds = $all('details.nav-dd, details.nav-mobile');
  if (dds.length) {
    document.addEventListener('click', function (e) {
      dds.forEach(function (d) {
        if (d.open && !d.contains(e.target)) d.open = false;
      });
    });
    dds.forEach(function (d) {
      d.addEventListener('toggle', function () {
        if (d.open) {
          dds.forEach(function (other) {
            if (other !== d && other.open) other.open = false;
          });
        }
      });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        dds.forEach(function (d) { d.open = false; });
      }
    });
  }
  // The phone menu is a <details>: close it after a link inside it is tapped (a same-page #link leaves it open otherwise).
  $all('details.nav-mobile a').forEach(function (a) {
    a.addEventListener('click', function () { var d = a.closest('details'); if (d) d.open = false; });
  });

  // ---- 1. Live EIA diesel index with visible as-of date
  var dieselPrice = 3.85;
  var dieselWeekText = '';
  var dieselLive = false;
  var onDiesel = [];
  var dieselEls = $all('[data-diesel]');
  if ((dieselEls.length || document.getElementById('qe-diesel-hint')) && window.fetch) {
    fetch('/api/live?diesel', { headers: { Accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.price) return;
        dieselPrice = Number(d.price);
        dieselLive = true;
        var wk = d.week ? new Date(d.week + 'T12:00:00') : null;
        var dateStr = wk && !isNaN(wk)
          ? wk.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
          : '';
        dieselWeekText = dateStr ? 'EIA week of ' + dateStr : 'EIA weekly retail';
        dieselEls.forEach(function (el) {
          el.textContent = money(d.price, true) + '/gal (' + dieselWeekText + ')';
          el.title = 'U.S. on-highway diesel, ' + dieselWeekText;
        });
        onDiesel.forEach(function (fn) { fn(dieselPrice); });
      })
      .catch(function () {});
  }

  // ---- 2. FMCSA carrier lookup (#lookup)
  var lookup = document.getElementById('lookup');
  if (lookup) {
    var readyChecked = false;
    if (window.fetch) {
      fetch('/api/live?ready', { headers: { Accept: 'application/json' } })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          readyChecked = true;
          if (d && d.fmcsa) lookup.hidden = false;
        })
        .catch(function () {});
    }
    var kind = 'mc';
    var input = lookup.querySelector('input');
    var out = document.getElementById('lookup-out');
    var msg = document.getElementById('lookup-msg');
    var segs = $all('[data-kind]', lookup);
    var say = function (t, isErr) {
      if (!msg) return;
      msg.textContent = t || '';
      msg.hidden = !t;
      msg.className = 'lookup-msg' + (isErr ? ' is-err' : '');
      if (input) input.setAttribute('aria-invalid', isErr ? 'true' : 'false');
    };
    segs.forEach(function (b) {
      b.addEventListener('click', function () {
        kind = b.getAttribute('data-kind') || 'mc';
        segs.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
        if (input) {
          input.placeholder = kind === 'mc' ? 'MC number, e.g. 135797' : 'USDOT number, e.g. 80806';
          input.setAttribute('aria-label', kind === 'mc' ? 'MC number' : 'USDOT number');
          say('', false);
          input.focus();
        }
      });
    });
    var pct = function (v) { return v == null ? '–' : (Math.round(v * 10) / 10) + '%'; };
    var rating = { S: 'Satisfactory', C: 'Conditional', U: 'Unsatisfactory' };
    var set = function (id, html) { var el = document.getElementById(id); if (el) el.innerHTML = html; };
    var esc = function (s) {
      return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
      });
    };
    lookup.addEventListener('submit', function (e) {
      e.preventDefault();
      var raw = (input && input.value ? input.value : '').trim();
      if (/^\s*(mc|mx|ff)/i.test(raw)) kind = 'mc';
      var digits = raw.replace(/^\s*(mc|mx|ff)[-\s]*/i, '').replace(/\D/g, '');
      if (!digits || digits.length > 8) {
        if (out) out.hidden = true;
        say('Enter a valid ' + (kind === 'mc' ? 'MC' : 'USDOT') + ' number (digits only, up to 8 digits).', true);
        return;
      }
      if (!window.fetch) {
        say('Live FMCSA lookup requires a modern browser connection.', true);
        return;
      }
      var btn = lookup.querySelector('button[type=submit]');
      if (btn) btn.disabled = true;
      say('Querying FMCSA public safety registry…', false);
      if (out) out.hidden = true;
      fetch('/api/live?' + kind + '=' + digits, { headers: { Accept: 'application/json' } })
        .then(function (r) {
          return r.json().then(function (j) { return { ok: r.ok, status: r.status, j: j }; })
            .catch(function () { return { ok: r.ok, status: r.status, j: null }; });
        })
        .then(function (res) {
          if (btn) btn.disabled = false;
          if (res.status === 404) {
            say('No carrier found on file with FMCSA under that ' + (kind === 'mc' ? 'MC' : 'USDOT') + ' number.', true);
            return;
          }
          if (!res.ok || !res.j) {
            say(readyChecked
              ? 'FMCSA did not return a record just now. Verify the number or try again shortly.'
              : 'Live FMCSA lookup is available on the hosted site or when API keys are configured.', true);
            return;
          }
          var c = res.j;
          say('', false);
          set('lk-name', esc(c.legalName || c.dbaName || 'Carrier'));
          set('lk-meta', esc([
            'USDOT ' + (c.dotNumber || '–'),
            c.mcNumber ? 'MC ' + c.mcNumber : null,
            c.dbaName && c.legalName && c.dbaName !== c.legalName ? 'doing business as ' + c.dbaName : null,
            [c.city, c.state].filter(Boolean).join(', ')
          ].filter(Boolean).join(' · ')));
          set('lk-auth', c.allowedToOperate === true
            ? '<span class="st-dot ok">Authorized</span>'
            : c.allowedToOperate === false
              ? '<span class="st-dot bad">Not authorized</span>'
              : '<span class="st-dot">Not stated</span>');
          set('lk-fleet', (c.powerUnits == null ? '–' : c.powerUnits.toLocaleString('en-US')) + ' <small>trucks</small> · ' + (c.drivers == null ? '–' : c.drivers.toLocaleString('en-US')) + ' <small>drivers</small>');
          set('lk-doos', pct(c.driverOosRate) + ' <small>national ' + pct(c.driverOosNational) + '</small>');
          set('lk-voos', pct(c.vehicleOosRate) + ' <small>national ' + pct(c.vehicleOosNational) + '</small>');
          set('lk-crash', c.crashes == null ? '–' : c.crashes.toLocaleString('en-US') + ' <small>last 24 months</small>');
          set('lk-rating', esc(rating[c.safetyRating] || 'Not rated'));
          if (out) out.hidden = false;
        })
        .catch(function () {
          if (btn) btn.disabled = false;
          say('Unable to reach FMCSA just now. Check your connection or submit your MC/USDOT in the intake form below.', true);
        });
    });
  }

  // ---- 3. Stage tabs (desk.html 6-tab interactive showcase)
  $all('[data-stages]').forEach(function (root) {
    var tabs = $all('[role=tab]', root);
    if (!tabs.length) return;
    var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });
    var i = 0, timer = null, playing = !reduce, seen = false;
    var ms = 7500;
    root.style.setProperty('--stage-ms', ms + 'ms');
    var show = function (n, focus) {
      i = (n + tabs.length) % tabs.length;
      tabs.forEach(function (t, k) {
        var on = k === i;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        if (panels[k]) panels[k].hidden = !on;
        var run = t.querySelector('.run');
        if (run) {
          run.classList.remove('go');
          if (!reduce && on && playing && seen) {
            void run.offsetWidth;
            run.classList.add('go');
          }
        }
      });
      if (focus) tabs[i].focus();
      var nextPanel = panels[(i + 1) % panels.length];
      var img = nextPanel ? nextPanel.querySelector('img[loading=lazy]') : null;
      if (img) img.loading = 'eager';
    };
    var tick = function () {
      clearTimeout(timer);
      if (!reduce && playing && seen) timer = setTimeout(function () { show(i + 1); tick(); }, ms);
    };
    var stop = function () {
      playing = false;
      clearTimeout(timer);
      tabs.forEach(function (t) {
        var r = t.querySelector('.run');
        if (r) r.classList.remove('go');
      });
    };
    tabs.forEach(function (t, k) {
      t.addEventListener('click', function () { stop(); show(k); });
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          stop();
          show(i + (e.key === 'ArrowRight' ? 1 : -1), true);
        }
      });
    });
    if (!reduce) {
      root.addEventListener('pointerenter', function () {
        if (playing) {
          clearTimeout(timer);
          var r = tabs[i].querySelector('.run');
          if (r) r.style.animationPlayState = 'paused';
        }
      });
      root.addEventListener('pointerleave', function () {
        if (playing) {
          var r = tabs[i].querySelector('.run');
          if (r) r.style.animationPlayState = '';
          show(i);
          tick();
        }
      });
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (es) {
          es.forEach(function (en) {
            seen = en.isIntersecting;
            if (seen) { show(i); tick(); } else clearTimeout(timer);
          });
        }, { threshold: 0.35 }).observe(root);
      }
    }
    show(0);
  });

  // ---- 4. Core Desk fleet calculator (exact plans.ts formula: max(349, 99 + 25 * n), 50+ By agreement, 12-for-10 annual)
  var trucks = document.getElementById('trucks');
  if (trucks) {
    var nOut = document.getElementById('trucks-n');
    var mOut = document.getElementById('trucks-month');
    var yOut = document.getElementById('trucks-year');
    var eOut = document.getElementById('trucks-eff');
    var billingBtns = $all('[data-desk-billing]');
    var annualMode = false;

    var formatEff = function (n) {
      return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    };

    var draw = function () {
      var n = Number(trucks.value);
      if (n >= 50) {
        if (nOut) nOut.textContent = '50+';
        if (mOut) mOut.textContent = 'By agreement';
        if (yOut) yOut.textContent = 'Enterprise tier — dedicated scoping & rollout';
        if (eOut) eOut.textContent = 'Multi-entity governance, EDI, & custom connectors';
        return;
      }
      var month = Math.max(349, 99 + 25 * n);
      var annualLump = month * 10;
      var effMonth = annualLump / 12;
      if (nOut) nOut.textContent = String(n) + (n === 1 ? ' truck' : ' trucks');
      if (annualMode) {
        if (mOut) mOut.textContent = money(annualLump) + ' / yr';
        if (yOut) yOut.textContent = formatEff(effMonth) + '/mo effective (12 months for the price of 10)';
        if (eOut) eOut.textContent = 'Compared to ' + money(month) + '/mo billed monthly';
      } else {
        if (mOut) mOut.textContent = money(month) + ' a month';
        if (yOut) yOut.textContent = 'or ' + money(annualLump) + ' a year (' + formatEff(effMonth) + '/mo effective, 2 months free)';
        if (eOut) eOut.textContent = n <= 10 ? '$349/mo minimum covers up to 10 trucks' : '$349 base + ' + money((n - 10) * 25) + ' for ' + (n - 10) + ' additional trucks';
      }
    };

    billingBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        annualMode = btn.getAttribute('data-desk-billing') === 'annual';
        billingBtns.forEach(function (b) {
          b.setAttribute('aria-pressed', String(b === btn));
        });
        draw();
      });
    });

    trucks.addEventListener('input', draw);
    trucks.addEventListener('change', draw);
    draw();
  }

  // ---- 5. Driver App quick margin check (#quick) with calm validation & error state
  var quick = document.getElementById('quick');
  if (quick) {
    var RIGS = {
      van:    { label: 'typical dry van',   cost: '2.14', offer: '1,850', loaded: '740', emptyTrap: '185', emptyBack: '25', fixed: '3,200', miles: '9,000', mpg: '6.5',  varPm: '0.95' },
      reefer: { label: 'typical reefer',    cost: '2.45', offer: '2,150', loaded: '740', emptyTrap: '185', emptyBack: '25', fixed: '3,800', miles: '9,000', mpg: '5.5',  varPm: '1.08' },
      box:    { label: 'typical box truck', cost: '1.65', offer: '840',   loaded: '420', emptyTrap: '120', emptyBack: '20', fixed: '2,200', miles: '6,500', mpg: '10',   varPm: '0.80' },
      cargo:  { label: 'typical cargo van', cost: '1.15', offer: '540',   loaded: '360', emptyTrap: '140', emptyBack: '20', fixed: '1,400', miles: '7,000', mpg: '16',   varPm: '0.62' }
    };
    var rigKey = 'van';
    var scenKey = 'trap';
    var customLoad = false;
    var fRaw = function (name) { var el = quick.elements[name]; return el ? String(el.value || '').trim() : ''; };
    var fNum = function (name) {
      var s = fRaw(name).replace(/[^0-9.\-]/g, '');
      if (!s) return NaN;
      var v = parseFloat(s);
      return isFinite(v) ? v : NaN;
    };
    var box = document.getElementById('quick-out');
    var word = document.getElementById('quick-word');
    var quickErr = document.getElementById('quick-err');
    var costHint = document.getElementById('q-cost-hint');
    var dieselHint = document.getElementById('qe-diesel-hint');
    var est = document.getElementById('quick-est');
    var estOut = document.getElementById('qe-out');
    var scenBtns = $all('[data-scen]', quick);
    var rigBtns = $all('[data-rig]', quick);
    var put = function (id, t) { var el = document.getElementById(id); if (el) el.textContent = t; };
    var setPressed = function (list, attr, active) {
      list.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute(attr) === active)); });
    };
    var updateDieselHint = function () {
      if (!dieselHint) return;
      dieselHint.textContent = (dieselLive ? 'EIA diesel ' : 'diesel baseline ') + money(dieselPrice, true) + '/gal' + (dieselWeekText ? ' (' + dieselWeekText + ')' : '');
    };
    var setQuickErr = function (msg) {
      if (!quickErr) return;
      quickErr.textContent = msg || '';
      quickErr.hidden = !msg;
    };
    var calc = function () {
      var offer = fNum('offer'), loaded = fNum('loaded'), empty = fNum('empty'), cost = fNum('cost');
      if (isNaN(empty)) empty = 0;
      var invalid = isNaN(offer) || isNaN(loaded) || isNaN(cost) || offer <= 0 || loaded <= 0 || cost <= 0 || empty < 0;
      if (invalid) {
        if (box) box.className = 'quick-out';
        if (word) word.textContent = 'Check inputs';
        setQuickErr('Enter positive dollar offer, loaded miles, and cost per mile (deadhead cannot be negative).');
        ['qo-loaded', 'qo-all', 'qo-cost', 'qo-net'].forEach(function (id) { put(id, '–'); });
        ['qo-loaded-sub', 'qo-all-sub', 'qo-cost-sub'].forEach(function (id) { put(id, ''); });
        return;
      }
      setQuickErr('');
      var miles = loaded + empty;
      var net = offer - cost * miles;
      if (box) box.className = 'quick-out ' + (net >= 0 ? 'good' : 'bad');
      if (word) word.textContent = net >= 0 ? 'Above your cost' : 'Below your cost';
      put('qo-loaded', money(offer / loaded, true) + '/mi');
      put('qo-loaded-sub', '(' + loaded.toLocaleString('en-US') + ' loaded)');
      put('qo-all', money(offer / miles, true) + '/mi');
      put('qo-all-sub', '(' + miles.toLocaleString('en-US') + ' total)');
      put('qo-cost', money(cost * miles));
      put('qo-cost-sub', '(' + miles.toLocaleString('en-US') + ' × ' + money(cost, true) + ')');
      put('qo-net', (net >= 0 ? '+' : '') + money(net));
    };
    var calcEstimate = function (applyToCost) {
      var fixed = fNum('qe_fixed'), moMiles = fNum('qe_miles'), mpg = fNum('qe_mpg'), varPm = fNum('qe_var');
      if (isNaN(fixed) || fixed < 0) fixed = 0;
      if (isNaN(varPm) || varPm < 0) varPm = 0;
      if (isNaN(moMiles) || moMiles <= 0 || isNaN(mpg) || mpg <= 0) {
        if (estOut) estOut.textContent = 'Enter monthly miles above 0 and truck MPG above 0 to estimate your cost per mile.';
        return;
      }
      var cpm = (fixed / moMiles) + (dieselPrice / mpg) + varPm;
      var rounded = cpm.toFixed(2);
      if (estOut) {
        estOut.textContent = '';
        estOut.appendChild(document.createTextNode('Rough estimate: '));
        var b = document.createElement('b');
        b.textContent = '$' + rounded + '/mi';
        estOut.appendChild(b);
        estOut.appendChild(document.createTextNode(' (uses ' + (dieselLive ? 'live EIA diesel ' : 'diesel baseline ') + money(dieselPrice, true) + '/gal' + (dieselWeekText ? ' · ' + dieselWeekText : '') + '). The app calculates your exact break-even from all bills in 4 steps.'));
      }
      if (applyToCost) {
        quick.elements.cost.value = rounded;
        if (costHint) costHint.textContent = 'from your estimate';
        setPressed(rigBtns, 'data-rig', '');
        calc();
      }
    };
    var applyPreset = function (updateLoad) {
      var r = RIGS[rigKey] || RIGS.van;
      quick.elements.cost.value = r.cost;
      if (costHint) costHint.textContent = r.label;
      if (quick.elements.qe_fixed) {
        quick.elements.qe_fixed.value = r.fixed;
        quick.elements.qe_miles.value = r.miles;
        quick.elements.qe_mpg.value = r.mpg;
        quick.elements.qe_var.value = r.varPm;
      }
      if (updateLoad) {
        quick.elements.offer.value = r.offer;
        quick.elements.loaded.value = r.loaded;
        quick.elements.empty.value = scenKey === 'back' ? r.emptyBack : r.emptyTrap;
        customLoad = false;
      }
      setPressed(rigBtns, 'data-rig', rigKey);
      setPressed(scenBtns, 'data-scen', scenKey);
      calcEstimate(false);
      calc();
    };
    scenBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        scenKey = b.getAttribute('data-scen') || 'trap';
        var r = RIGS[rigKey] || RIGS.van;
        var hasValidBase = fNum('offer') > 0 && fNum('loaded') > 0 && fNum('cost') > 0;
        if (customLoad && hasValidBase) {
          quick.elements.empty.value = scenKey === 'back' ? r.emptyBack : r.emptyTrap;
          setPressed(scenBtns, 'data-scen', scenKey);
          calc();
        } else {
          applyPreset(true);
        }
      });
    });
    rigBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        rigKey = b.getAttribute('data-rig') || 'van';
        applyPreset(!customLoad);
      });
    });
    if (est) {
      est.addEventListener('toggle', function () {
        if (est.open) calcEstimate(true);
      });
    }
    quick.addEventListener('input', function (e) {
      var name = e.target && e.target.name;
      if (name && name.indexOf('qe_') === 0) {
        calcEstimate(true);
        return;
      }
      if (name === 'cost') {
        if (costHint) costHint.textContent = 'your number';
        setPressed(rigBtns, 'data-rig', '');
      }
      if (name === 'offer' || name === 'loaded' || name === 'empty') {
        customLoad = true;
        setPressed(scenBtns, 'data-scen', '');
      }
      calc();
    });
    quick.addEventListener('submit', function (e) { e.preventDefault(); calc(); });
    onDiesel.push(function () {
      updateDieselHint();
      calcEstimate(Boolean(est && est.open));
    });
    updateDieselHint();
    applyPreset(true);
  }

  // ---- 6. Pricing page audience tab switcher ([data-pricing-tabs])
  var pricingRoot = document.querySelector('[data-pricing-tabs]');
  if (pricingRoot) {
    var pTabs = $all('[role=tab][data-plan-tab]', pricingRoot);
    var pPanels = pTabs.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });
    var selectPricing = function (key, updateUrl) {
      var matched = 0;
      pTabs.forEach(function (t, idx) {
        if (t.getAttribute('data-plan-tab') === key) matched = idx;
      });
      pTabs.forEach(function (t, idx) {
        var on = idx === matched;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        if (pPanels[idx]) pPanels[idx].hidden = !on;
      });
      if (updateUrl && window.history && window.history.replaceState) {
        try {
          var u = new URL(window.location.href);
          if (!u.searchParams.has('c') && !u.searchParams.has('manage')) {
            u.searchParams.set('plan', pTabs[matched].getAttribute('data-plan-tab'));
            window.history.replaceState(null, '', u.pathname + u.search + u.hash);
          }
        } catch (_e) {}
      }
    };

    var params = new URLSearchParams(window.location.search);
    var initialPlan = 'app';
    if (!params.has('c') && !params.has('manage')) {
      var qPlan = (params.get('plan') || '').toLowerCase();
      if (qPlan === 'desk' || qPlan === 'fleet' || qPlan === 'fleets' || qPlan === 'enterprise') initialPlan = 'desk';
      else if (qPlan === 'tms' || qPlan === 'consulting' || qPlan === 'leak-read' || qPlan === 'signals') initialPlan = 'consulting';
      else initialPlan = 'app';
    }
    selectPricing(initialPlan, false);

    pTabs.forEach(function (t, idx) {
      t.addEventListener('click', function () {
        selectPricing(t.getAttribute('data-plan-tab'), true);
      });
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          var next = (idx + (e.key === 'ArrowRight' ? 1 : -1) + pTabs.length) % pTabs.length;
          selectPricing(pTabs[next].getAttribute('data-plan-tab'), true);
          pTabs[next].focus();
        }
      });
    });
  }

  // ---- 7. Integrations directory: search and group filter (integrations.html)
  // The Desk's old #integrations anchor now lives on its own page; a shared link like desk.html#integrations lands there.
  if (location.hash === '#integrations' && /\/desk(\.html)?$/.test(location.pathname)) {
    location.replace('integrations.html');
    return;
  }
  var intDir = document.querySelector('[data-int-directory]');
  if (intDir) {
    var catBtns = $all('[data-int-filter]', intDir);
    var groups = $all('[data-int-cat]', intDir);
    var searchInput = document.getElementById('int-search');
    var emptyState = document.getElementById('int-empty');
    var countEl = document.getElementById('int-count');
    var totalNames = $all('li', intDir).length;
    var activeCat = 'all';
    var norm = function (t) { return String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, ''); };

    var applyIntFilter = function () {
      var q = searchInput ? norm(searchInput.value) : '';
      var names = 0, shownGroups = 0;
      groups.forEach(function (g) {
        var cat = g.getAttribute('data-int-cat') || '';
        var catMatch = activeCat === 'all' || cat === activeCat;
        var groupHit = !!q && norm(g.querySelector('h3').textContent).indexOf(q) !== -1;
        var hits = 0;
        $all('li', g).forEach(function (li) {
          var hit = !q || groupHit || norm(li.textContent).indexOf(q) !== -1;
          li.hidden = !hit;
          li.classList.toggle('is-hit', !!q && hit && !groupHit);
          if (hit) hits++;
        });
        var show = catMatch && hits > 0;
        g.hidden = !show;
        if (show) { shownGroups++; names += hits; }
      });
      if (emptyState) emptyState.hidden = names > 0;
      if (countEl) {
        countEl.textContent = (!q && activeCat === 'all')
          ? totalNames + ' connections in ' + groups.length + ' groups'
          : names + (names === 1 ? ' connection' : ' connections') + ' in ' + shownGroups + (shownGroups === 1 ? ' group' : ' groups');
      }
    };
    var pick = function (cat) {
      activeCat = cat;
      catBtns.forEach(function (b) { b.setAttribute('aria-pressed', String((b.getAttribute('data-int-filter') || 'all') === cat)); });
      applyIntFilter();
    };

    catBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cat = btn.getAttribute('data-int-filter') || 'all';
        pick(cat);
        if (history.replaceState) history.replaceState(null, '', cat === 'all' ? location.pathname : '#' + cat);
      });
    });
    if (searchInput) searchInput.addEventListener('input', applyIntFilter);
    // A link to integrations.html#tms opens on that group.
    var fromHash = location.hash.slice(1);
    if (fromHash && catBtns.some(function (b) { return b.getAttribute('data-int-filter') === fromHash; })) pick(fromHash);
  }

  // ---- 8. Full-size screenshot lightbox (.shot-frame)
  var frames = $all('.shot-frame');
  if (frames.length) {
    var lb = document.createElement('div');
    lb.className = 'shot-lb';
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', 'Full-size screenshot');
    lb.hidden = true;
    var lbImg = null;
    var lbCap = document.createElement('p');
    lbCap.className = 'shot-lb-cap';
    var lbClose = document.createElement('button');
    lbClose.type = 'button';
    lbClose.className = 'shot-lb-close';
    lbClose.textContent = 'Close';
    lb.appendChild(lbCap);
    lb.appendChild(lbClose);
    document.body.appendChild(lb);

    var opener = null;
    var prevOverflow = '';
    var closeLb = function () {
      if (lb.hidden) return;
      lb.hidden = true;
      document.documentElement.style.overflow = prevOverflow;
      if (opener && opener.focus) opener.focus({ preventScroll: true });
      opener = null;
    };
    var openLb = function (img, trigger) {
      opener = trigger || img;
      if (!lbImg) {
        lbImg = document.createElement('img');
        lb.insertBefore(lbImg, lbCap);
      }
      lbImg.src = img.currentSrc || img.src;
      lbImg.alt = img.alt || '';
      lbCap.textContent = img.alt || '';
      lbCap.hidden = !img.alt;
      prevOverflow = document.documentElement.style.overflow;
      document.documentElement.style.overflow = 'hidden';
      lb.hidden = false;
      lbClose.focus({ preventScroll: true });
    };
    lbClose.addEventListener('click', closeLb);
    lb.addEventListener('click', function (e) {
      if (e.target === lb || (lbImg && e.target === lbImg)) closeLb();
    });
    document.addEventListener('keydown', function (e) {
      if (!lb.hidden && e.key === 'Escape') { e.preventDefault(); closeLb(); }
    });

    frames.forEach(function (frame) {
      var img = frame.querySelector('img');
      if (!img) return;
      frame.setAttribute('data-zoomable', '');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'shot-zoom';
      btn.textContent = 'Expand';
      btn.setAttribute('aria-label', 'View full size: ' + (img.alt || 'screenshot'));
      frame.appendChild(btn);
      var launch = function (e) {
        e.preventDefault();
        openLb(img, btn);
      };
      btn.addEventListener('click', launch);
      img.addEventListener('click', launch);
    });
  }

  // ---- 9. Integration logo row: each slot crossfades through its logos about every 3 s, staggered.
  //         Still with reduced motion; paused while the row is off screen or the tab is hidden.
  $all('[data-logo-row]').forEach(function (row) {
    if (reduce) return;
    var slots = $all('.logo-slot', row).map(function (s) { return { el: s, items: $all(':scope > *', s), i: 0 }; })
      .filter(function (s) { return s.items.length > 1; });
    if (!slots.length) return;
    var timer = null, k = 0, onScreen = true;
    var step = function () {
      var s = slots[k % slots.length];
      k++;
      if (s.el.offsetParent !== null) {
        s.items[s.i].classList.remove('on');
        s.i = (s.i + 1) % s.items.length;
        s.items[s.i].classList.add('on');
      }
    };
    var run = function () { if (!timer && onScreen && !document.hidden) timer = setInterval(step, 3000 / slots.length); };
    var halt = function () { clearInterval(timer); timer = null; };
    document.addEventListener('visibilitychange', function () { if (document.hidden) halt(); else run(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { es.forEach(function (en) { onScreen = en.isIntersecting; if (onScreen) run(); else halt(); }); }).observe(row);
    }
    run();
  });
})();
