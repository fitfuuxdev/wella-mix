/* per-site signature widgets: zone map, breathing ring, mood switcher, route cards */
(function () {
  'use strict';
  if (!window.MT) return;
  var q = MT.q, qa = MT.qa, on = MT.on, fmtMoney = MT.fmtMoney;

  /* ---------- zone map + complexes ---------- */
  qa('[data-zmap]').forEach(function (root) {
    var zoneBtns = qa('.zmap-body .zone-btn[data-zone]', root);
    var compBtns = qa('[data-complex]', root);
    var areas = qa('[data-zone-area]', root);
    var info = q('[data-zone-info]', root);
    var totalEl = q('[data-zone-total]', root);
    var countEl = q('[data-zone-count]', root);
    var sendBtn = q('[data-zone-send]', root);
    var resetBtn = q('[data-zone-reset]', root);
    var complex = null;
    function renderInfo() {
      if (!info) return;
      var first = null;
      zoneBtns.forEach(function (b) { if (!first && b.classList.contains('is-active')) first = b; });
      info.classList.remove('is-swap'); void info.offsetWidth;
      if (complex) {
        info.innerHTML = '<div class="zi-top"><h3>' + complex.getAttribute('data-title') + '</h3><span class="zi-price">' + fmtMoney(parseFloat(complex.getAttribute('data-price'))) + '</span></div><p>' + complex.getAttribute('data-desc') + '</p><div class="zi-comp">В комплекс входит: <b>' + complex.getAttribute('data-includes') + '</b></div>';
      } else if (first) {
        info.innerHTML = '<div class="zi-top"><h3>' + first.getAttribute('data-title') + '</h3><span class="zi-price">' + fmtMoney(parseFloat(first.getAttribute('data-price'))) + '</span></div><p>' + first.getAttribute('data-desc') + '</p>' + (first.getAttribute('data-comp') ? '<div class="zi-comp"><b>Выгоднее комплексом:</b> ' + first.getAttribute('data-comp') + '</div>' : '');
      } else {
        info.innerHTML = '<div class="zi-top"><h3>Выберите зону</h3></div><p>Нажмите на точку на схеме или на зону в списке — здесь появится цена и подсказка, как выгоднее. Можно выбрать несколько зон или готовый комплекс.</p>';
      }
      info.classList.add('is-swap');
    }
    function calc() {
      var sum = 0, list = [];
      if (complex) {
        sum = parseFloat(complex.getAttribute('data-price')) || 0;
        list.push(complex.getAttribute('data-title') + ' — ' + fmtMoney(sum));
      } else {
        zoneBtns.forEach(function (b) {
          if (b.classList.contains('is-active')) {
            var p = parseFloat(b.getAttribute('data-price')) || 0; sum += p;
            list.push(b.getAttribute('data-title') + ' — ' + fmtMoney(p));
          }
        });
      }
      root._list = list; root._sum = sum; root._complex = complex ? complex.getAttribute('data-title') : '';
      if (totalEl) { totalEl.textContent = fmtMoney(sum); totalEl.classList.remove('is-bump'); void totalEl.offsetWidth; totalEl.classList.add('is-bump'); }
      if (countEl) countEl.textContent = list.length;
      renderInfo();
    }
    function setZone(btn) {
      var act = !btn.classList.contains('is-active');
      btn.classList.toggle('is-active', act);
      btn.setAttribute('aria-pressed', act ? 'true' : 'false');
      var key = btn.getAttribute('data-zone');
      areas.forEach(function (a) {
        var onNow = a.getAttribute('data-zone-area') === key;
        a.classList.toggle('is-active', onNow);
        a.setAttribute('aria-pressed', onNow ? 'true' : 'false');
      });
      if (act) { complex = null; compBtns.forEach(function (c) { c.classList.remove('is-active'); c.setAttribute('aria-pressed', 'false'); }); }
      calc();
    }
    zoneBtns.forEach(function (b) {
      on(b, 'click', function () { setZone(b); });
    });
    areas.forEach(function (a) {
      var key = a.getAttribute('data-zone-area');
      on(a, 'click', function () {
        var btn = zoneBtns.filter(function (b) { return b.getAttribute('data-zone') === key; })[0];
        if (btn) setZone(btn);
      });
    });
    compBtns.forEach(function (c) {
      on(c, 'click', function () {
        var act = !c.classList.contains('is-active');
        compBtns.forEach(function (x) { x.classList.remove('is-active'); x.setAttribute('aria-pressed', 'false'); });
        zoneBtns.forEach(function (b) { b.classList.remove('is-active'); b.setAttribute('aria-pressed', 'false'); });
        areas.forEach(function (a) { a.classList.remove('is-active'); a.setAttribute('aria-pressed', 'false'); });
        if (act) { c.classList.add('is-active'); c.setAttribute('aria-pressed', 'true'); complex = c; } else complex = null;
        calc();
      });
    });
    on(resetBtn, 'click', function () {
      zoneBtns.forEach(function (b) { b.classList.remove('is-active'); b.setAttribute('aria-pressed', 'false'); });
      compBtns.forEach(function (c) { c.classList.remove('is-active'); c.setAttribute('aria-pressed', 'false'); });
      areas.forEach(function (a) { a.classList.remove('is-active'); a.setAttribute('aria-pressed', 'false'); });
      complex = null; calc();
    });
    on(sendBtn, 'click', function () {
      var list = root._list || [];
      if (!list.length) { MT.showToast('Выберите зону или комплекс'); return; }
      var text = 'Здравствуйте! Пишу с сайта' + (window.SITE && window.SITE.name ? ' «' + window.SITE.name + '»' : '') + '.\nХочу записаться на лазерную эпиляцию (Lotus):\n' + (root._complex ? '• ' + root._complex + ' — ' + fmtMoney(root._sum) : list.map(function (x) { return '• ' + x; }).join('\n') + '\nИтого: ' + fmtMoney(root._sum)) + '\nПодскажите, пожалуйста, удобное время.';
      MT.sendText(text);
    });
    calc();
  });

  /* ---------- breathing ring ---------- */
  qa('[data-breath]').forEach(function (root) {
    var stage = q('.breath-stage', root), orb = q('.breath-orb', root), ring = q('.breath-ring', root), phaseEl = q('.breath-phase', root), timerEl = q('.breath-timer-num', root), cyclesEl = q('[data-breath-cycles]', root), startBtn = q('[data-breath-start]', root);
    var patterns = {
      '478': { name: '4–7–8', phases: [['Вдох', 4], ['Задержка', 7], ['Выдох', 8]] },
      '446': { name: '4–4–6', phases: [['Вдох', 4], ['Задержка', 4], ['Выдох', 6]] },
      '55': { name: '5–5', phases: [['Вдох', 5], ['Выдох', 5]] }
    };
    var key = '478';
    var running = false, raf = null, t0 = 0, cycles = 0, lastPhase = -1;
    var input = q('input[name="breath-pattern"]:checked', root); if (input) key = input.value;
    qa('input[name="breath-pattern"]', root).forEach(function (r) { on(r, 'change', function () { if (r.checked) { key = r.value; stop(); } }); });
    function total() { return patterns[key].phases.reduce(function (s, p) { return s + p[1]; }, 0); }
    function setOrb(scale) { if (orb) orb.style.transform = 'scale(' + scale.toFixed(3) + ')'; }
    function paint(p) {
      var pat = patterns[key], t = (p * total()) % total(), acc = 0, idx = 0, local = 0;
      for (var i = 0; i < pat.phases.length; i++) {
        var d = pat.phases[i][1];
        if (t < acc + d) { idx = i; local = t - acc; break; }
        acc += d;
      }
      var dur = pat.phases[idx][1], prog = local / dur, label = pat.phases[idx][0];
      if (phaseEl) phaseEl.textContent = label;
      if (timerEl) timerEl.textContent = Math.max(1, Math.ceil(dur - local));
      if (ring) ring.style.setProperty('--prog', (p * 360).toFixed(1) + 'deg');
      var n = pat.phases.length, minS = 0.78;
      if (n === 2) { setOrb(idx === 0 ? minS + (1 - minS) * prog : 1 - (1 - minS) * prog); }
      else if (idx === 0) setOrb(minS + (1 - minS) * prog);
      else if (idx === 1) setOrb(1);
      else setOrb(1 - (1 - minS) * prog);
      if (idx !== lastPhase) { lastPhase = idx; if (idx === 0 && p > 0.01) { if (cyclesEl) cyclesEl.textContent = cycles; } }
      if (p >= 1) { cycles++; if (cyclesEl) cyclesEl.textContent = cycles; }
    }
    function frame(t) {
      if (!running) return;
      var el = (t - t0) / 1000, p = (el / total()) % 1;
      if (el >= total() * (cycles + 1)) { cycles = Math.floor(el / total()); }
      paint(p);
      raf = requestAnimationFrame(frame);
    }
    function start() {
      if (running) return;
      running = true; cycles = 0; lastPhase = -1; t0 = performance.now();
      if (startBtn) startBtn.querySelector('.btn-label').textContent = 'Остановить';
      if (stage) stage.classList.add('is-running');
      paint(0);
      if (MT.motionOK) raf = requestAnimationFrame(frame);
      else { if (phaseEl) phaseEl.textContent = 'Дышите спокойно'; if (timerEl) timerEl.textContent = patterns[key].name; }
    }
    function stop() {
      running = false; if (raf) cancelAnimationFrame(raf); raf = null;
      if (startBtn) startBtn.querySelector('.btn-label').textContent = 'Начать дыхание';
      if (stage) stage.classList.remove('is-running');
      setOrb(0.84);
      if (ring) ring.style.setProperty('--prog', '0deg');
      if (phaseEl) phaseEl.textContent = 'Попробуйте';
      if (timerEl) timerEl.textContent = patterns[key].name;
    }
    on(startBtn, 'click', function () { if (running) stop(); else start(); });
    on(q('[data-breath-reset]', root), 'click', function () { stop(); cycles = 0; if (cyclesEl) cyclesEl.textContent = '0'; });
    stop();
  });

  /* ---------- switcher cards (mood / route) ---------- */
  function initSwitcher(selector, itemSel) {
    qa(selector).forEach(function (root) {
      var cards = qa(itemSel, root);
      var now = q('[data-switcher-now]', root);
      function activate(card) {
        cards.forEach(function (c) {
          var act = c === card;
          c.classList.toggle('is-active', act);
          c.setAttribute('aria-pressed', act ? 'true' : 'false');
        });
        if (now) now.textContent = card.getAttribute('data-now') || '';
      }
      cards.forEach(function (c) {
        on(c, 'click', function (e) {
          if (e.target.closest && e.target.closest('a,button')) return;
          activate(c);
        });
        on(c, 'keydown', function (e) {
          if (e.target !== c) return;
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(c); }
        });
      });
      var def = q(itemSel + '.is-active', root) || cards[0];
      if (def) activate(def);
    });
  }
  initSwitcher('[data-mood]', '.mood-card');
  initSwitcher('[data-route]', '.route-card');
})();
