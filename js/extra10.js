/* Часть 2: поиск по прайсу, мини-тест, сравнение комплексов, сборка зон */
(function () {
  'use strict';
  if (!window.MT) return;
  var q = MT.q, qa = MT.qa, on = MT.on, fmtMoney = MT.fmtMoney;

  /* ---------- price explorer (Wella Mix) ---------- */
  qa('[data-explorer]').forEach(function (root) {
    var rows = qa('.px-row', root);
    var cats = qa('.px-cat', root);
    var input = q('[data-px-q]', root);
    var shownEl = q('[data-px-shown]', root);
    var totalEl = q('[data-px-count]', root);
    var moreBtn = q('[data-px-more]', root);
    var emptyEl = q('[data-px-empty]', root);
    var cat = 'all', page = 18;
    function norm(s) { return String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim(); }
    function apply() {
      var query = norm(input ? input.value : '');
      var matched = 0;
      rows.forEach(function (r) {
        var okCat = cat === 'all' || r.getAttribute('data-cat') === cat;
        var okQ = !query || norm(r.getAttribute('data-q')).indexOf(query) >= 0;
        var ok = okCat && okQ;
        if (ok) matched++;
        r.classList.toggle('is-off', !(ok && matched <= page));
      });
      if (shownEl) shownEl.textContent = Math.min(matched, page);
      if (totalEl) totalEl.textContent = matched;
      if (moreBtn) { moreBtn.hidden = matched <= page; moreBtn.textContent = 'Показать ещё ' + Math.max(0, matched - page); }
      if (emptyEl) emptyEl.classList.toggle('is-show', matched === 0);
    }
    cats.forEach(function (c) {
      on(c, 'click', function () {
        cats.forEach(function (x) { x.classList.toggle('is-active', x === c); x.setAttribute('aria-pressed', x === c ? 'true' : 'false'); });
        cat = c.getAttribute('data-cat'); page = 18; apply();
      });
    });
    on(input, 'input', function () { page = 18; apply(); });
    on(moreBtn, 'click', function () { page += 18; apply(); });
    apply();
  });

  /* ---------- quiz (Esteria) ---------- */
  qa('[data-quiz]').forEach(function (root) {
    var opts = qa('.qz-opt', root);
    var res = q('[data-qz-result]', root);
    var panels = qa('[data-qz-panel]', root);
    function show(key) {
      opts.forEach(function (o) {
        var a = o.getAttribute('data-qz') === key;
        o.classList.toggle('is-active', a); o.setAttribute('aria-pressed', a ? 'true' : 'false');
      });
      var pan = null;
      panels.forEach(function (p) { if (p.getAttribute('data-qz-panel') === key) pan = p; });
      if (!res || !pan) return;
      res.classList.remove('is-in'); void res.offsetWidth;
      res.innerHTML = pan.innerHTML;
      res.classList.add('is-in');
    }
    opts.forEach(function (o) { on(o, 'click', function () { show(o.getAttribute('data-qz')); }); });
    on(res, 'click', function (e) {
      var p = e.target.closest ? e.target.closest('[data-pick]') : null;
      if (!p) return;
      var v = p.getAttribute('data-pick');
      qa('form[data-book] input[name="bf-service"]').forEach(function (r) { r.checked = (r.value === v); });
    });
    if (opts.length) show(opts[0].getAttribute('data-qz'));
  });

  /* ---------- bundles (Cosmic Radiance) ---------- */
  qa('[data-bundles]').forEach(function (root) {
    qa('[data-bundle-card]', root).forEach(function (card) {
      var sum = 0;
      qa('[data-bz]', card).forEach(function (z) { sum += parseFloat(z.getAttribute('data-price')) || 0; });
      var price = parseFloat(card.getAttribute('data-bundle-price')) || 0;
      var sumEl = q('[data-bsum]', card), saveEl = q('[data-bsave]', card);
      if (sumEl) sumEl.textContent = fmtMoney(sum);
      if (saveEl) saveEl.textContent = fmtMoney(Math.max(0, sum - price));
      card.classList.toggle('is-saving', sum - price > 0);
    });
  });

  /* ---------- zones checklist (Irina) ---------- */
  qa('[data-zones]').forEach(function (root) {
    var items = qa('.zn-item', root);
    var totalEl = q('[data-zn-total]', root), countEl = q('[data-zn-count]', root), linesEl = q('[data-zn-lines]', root);
    var sendBtn = q('[data-zn-send]', root), resetBtn = q('[data-zn-reset]', root);
    var list = [], sum = 0;
    function render() {
      list = []; sum = 0;
      items.forEach(function (it) {
        if (it.classList.contains('is-active')) {
          var p = parseFloat(it.getAttribute('data-price')) || 0;
          sum += p; list.push({ n: it.getAttribute('data-name'), p: p });
        }
      });
      if (totalEl) { totalEl.textContent = fmtMoney(sum); totalEl.classList.remove('is-bump'); void totalEl.offsetWidth; totalEl.classList.add('is-bump'); }
      if (countEl) countEl.textContent = list.length;
      if (linesEl) {
        linesEl.innerHTML = '';
        if (!list.length) {
          var e = document.createElement('div'); e.className = 'cc-empty'; e.textContent = 'Отметьте зоны — список появится здесь.';
          linesEl.appendChild(e);
        } else {
          list.forEach(function (l) {
            var d = document.createElement('div'); d.className = 'cc-line';
            var s = document.createElement('span'); s.textContent = l.n;
            var b = document.createElement('b'); b.textContent = fmtMoney(l.p);
            d.appendChild(s); d.appendChild(b); linesEl.appendChild(d);
          });
        }
      }
    }
    items.forEach(function (it) {
      on(it, 'click', function () {
        var act = !it.classList.contains('is-active');
        it.classList.toggle('is-active', act); it.setAttribute('aria-pressed', act ? 'true' : 'false');
        render();
      });
    });
    on(resetBtn, 'click', function () { items.forEach(function (it) { it.classList.remove('is-active'); it.setAttribute('aria-pressed', 'false'); }); render(); });
    on(sendBtn, 'click', function () {
      if (!list.length) { MT.showToast('Сначала выберите зоны'); return; }
      var text = 'Здравствуйте! Пишу с сайта' + (window.SITE && window.SITE.name ? ' «' + window.SITE.name + '»' : '') + '.\nХочу записаться:\n' + list.map(function (l) { return '• ' + l.n + ' — ' + fmtMoney(l.p); }).join('\n') + '\nИтого: ' + fmtMoney(sum) + '\nПодскажите, пожалуйста, удобное время.';
      MT.sendText(text);
    });
    render();
  });
})();
