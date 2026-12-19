/* MultiTool site engine — interactions */
(function () {
  'use strict';
  var doc = document.documentElement;
  var body = document.body;
  var cfg = window.SITE || {};
  var motionOK = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!motionOK) doc.classList.add('no-motion');

  function q(s, r) { return (r || document).querySelector(s); }
  function qa(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function on(el, ev, fn, opt) { if (el) el.addEventListener(ev, fn, opt); }
  function fmtMoney(n) {
    var s = Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return s + ' ₽';
  }

  /* ---------- toast + clipboard ---------- */
  var toast;
  function showToast(text) {
    if (!toast) { toast = document.createElement('div'); toast.className = 'copied'; body.appendChild(toast); }
    toast.textContent = text || 'Скопировано';
    toast.classList.add('is-show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { toast.classList.remove('is-show'); }, 2200);
  }
  function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(text); return true; }
    } catch (e) {}
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
    } catch (e2) {}
    return false;
  }
  function sendText(text) {
    copyText(text);
    if (cfg.cta === 'tg' && cfg.tg) {
      window.open(cfg.tg, '_blank', 'noopener');
      showToast('Текст скопирован — вставьте его в Telegram');
      return;
    }
    var url = 'https://wa.me/' + (cfg.wa || '') + '?text=' + encodeURIComponent(text);
    var w = window.open(url, '_blank', 'noopener');
    if (!w) window.location.href = url;
  }

  /* ---------- boot ---------- */
  var booted = false;
  function hideBoot() {
    if (booted) return; booted = true;
    var b = q('.boot');
    if (b) b.classList.add('is-done');
    setTimeout(function () { if (b && b.parentNode) b.parentNode.removeChild(b); }, 1100);
    setTimeout(function () { qa('[data-split]').forEach(function (el) { el.classList.add('is-in'); }); }, 180);
  }
  if (document.readyState === 'complete') hideBoot(); else on(window, 'load', hideBoot);
  setTimeout(hideBoot, 1700);

  /* ---------- split words in hero heading ---------- */
  function splitWords(el) {
    if (el.getAttribute('data-split-done')) return;
    el.setAttribute('data-split-done', '1');
    var idx = 0;
    function makeW(text, i) {
      var w = document.createElement('span'); w.className = 'w'; w.style.setProperty('--i', i);
      var it = document.createElement('i'); it.textContent = text; w.appendChild(it); return w;
    }
    function fill(src, dst) {
      Array.prototype.slice.call(src.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          n.nodeValue.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) dst.appendChild(document.createTextNode(p));
            else dst.appendChild(makeW(p, idx++));
          });
        } else if (n.nodeType === 1) {
          if (n.tagName === 'BR') { dst.appendChild(n.cloneNode(true)); return; }
          var c = n.cloneNode(false); fill(n, c); dst.appendChild(c);
        }
      });
    }
    var frag = document.createDocumentFragment();
    fill(el, frag);
    el.textContent = ''; el.appendChild(frag);
  }
  qa('[data-split]').forEach(splitWords);

  /* ---------- reveal observer ---------- */
  if ('IntersectionObserver' in window && motionOK) {
    var revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); revealIO.unobserve(en.target); }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
    qa('[data-reveal]').forEach(function (el) { revealIO.observe(el); });
  } else {
    qa('[data-reveal]').forEach(function (el) { el.classList.add('is-in'); });
  }
  // safety: reveal anything already in first viewport after boot
  setTimeout(function () {
    qa('[data-reveal]').forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.95) el.classList.add('is-in');
    });
  }, 320);

  /* ---------- header, progress, to-top ---------- */
  var header = q('.site-header');
  var bar = q('.progress i');
  var toTop = q('.to-top');
  function onScroll() {
    var y = window.pageYOffset || doc.scrollTop || 0;
    if (header) header.classList.toggle('is-scrolled', y > 28);
    if (toTop) toTop.classList.toggle('is-show', y > 760);
    if (bar) {
      var h = doc.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, y / h) : 0) + ')';
    }
  }
  on(window, 'scroll', onScroll, { passive: true });
  on(window, 'resize', onScroll);
  onScroll();
  on(toTop, 'click', function () { window.scrollTo({ top: 0, behavior: motionOK ? 'smooth' : 'auto' }); });

  /* ---------- mobile menu ---------- */
  var burger = q('.burger');
  var mnav = q('.mnav');
  function setMenu(open) {
    if (!mnav || !burger) return;
    mnav.classList.toggle('is-open', open);
    burger.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    body.classList.toggle('is-locked', open);
  }
  on(burger, 'click', function () { setMenu(!mnav.classList.contains('is-open')); });
  qa('a', mnav).forEach(function (a) { on(a, 'click', function () { setMenu(false); }); });
  on(document, 'keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  /* ---------- counters ---------- */
  function animateCount(el) {
    if (el.getAttribute('data-counted')) return;
    el.setAttribute('data-counted', '1');
    var to = parseFloat(el.getAttribute('data-count')) || 0;
    var dec = parseInt(el.getAttribute('data-dec') || '0', 10);
    var comma = el.hasAttribute('data-comma');
    function fmt(v) {
      var s = v.toFixed(dec);
      if (comma) s = s.replace('.', ',');
      if (dec === 0) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
      return s;
    }
    if (!motionOK) { el.textContent = fmt(to); return; }
    var dur = 1500, t0 = performance.now();
    function step(t) {
      var p = Math.min(1, (t - t0) / dur);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(to * e);
      if (p < 1) requestAnimationFrame(step); else el.textContent = fmt(to);
    }
    requestAnimationFrame(step);
  }
  var counters = qa('[data-count]');
  if (counters.length) {
    if ('IntersectionObserver' in window && motionOK) {
      var cIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) { animateCount(en.target); cIO.unobserve(en.target); } });
      }, { threshold: 0.45 });
      counters.forEach(function (el) { cIO.observe(el); });
    } else counters.forEach(function (el) { el.textContent = (parseFloat(el.getAttribute('data-count')) || 0).toFixed(parseInt(el.getAttribute('data-dec') || '0', 10)).replace('.', el.hasAttribute('data-comma') ? ',' : '.'); });
  }

  /* ---------- generic tabs ---------- */
  qa('[data-tabs]').forEach(function (root) {
    var btns = qa('[data-tab]', root);
    var panes = qa('[data-panel]', root);
    btns.forEach(function (b) {
      on(b, 'click', function () {
        var k = b.getAttribute('data-tab');
        btns.forEach(function (x) {
          var act = x === b;
          x.classList.toggle('is-active', act);
          x.setAttribute('aria-selected', act ? 'true' : 'false');
          x.setAttribute('tabindex', act ? '0' : '-1');
        });
        panes.forEach(function (p) { p.classList.toggle('is-active', p.getAttribute('data-panel') === k); });
      });
    });
  });

  /* ---------- calculator / visit builder ---------- */
  qa('[data-calc]').forEach(function (root) {
    var inputs = qa('input[data-price], input[data-visit]', root);
    var totalEl = q('[data-total]', root);
    var countEl = q('[data-count-items]', root);
    var linesEl = q('[data-lines]', root);
    var sendBtn = q('[data-calc-send]', root);
    var resetBtn = q('[data-calc-reset]', root);
    var money = inputs.some(function (i) { return i.hasAttribute('data-price'); });
    function calc() {
      var sum = 0, lines = [];
      inputs.forEach(function (inp) {
        if (inp.checked) {
          var p = parseFloat(inp.getAttribute('data-price')) || 0;
          var n = inp.getAttribute('data-name') || inp.value;
          sum += p; lines.push({ n: n, p: p });
        }
      });
      root._lines = lines; root._sum = sum;
      if (totalEl) {
        totalEl.textContent = fmtMoney(sum);
        totalEl.classList.remove('is-bump'); void totalEl.offsetWidth; totalEl.classList.add('is-bump');
      }
      if (countEl) countEl.textContent = lines.length;
      if (linesEl) {
        linesEl.innerHTML = '';
        if (!lines.length) {
          var e = document.createElement('div'); e.className = 'cc-empty';
          e.textContent = money ? 'Пока ничего не выбрано — отметьте услуги.' : 'Отметьте то, что интересно, — список появится здесь.';
          linesEl.appendChild(e);
        } else {
          lines.forEach(function (l) {
            var d = document.createElement('div'); d.className = 'cc-line';
            var s = document.createElement('span'); s.textContent = l.n;
            d.appendChild(s);
            if (money) { var b = document.createElement('b'); b.textContent = fmtMoney(l.p); d.appendChild(b); }
            linesEl.appendChild(d);
          });
        }
      }
    }
    inputs.forEach(function (i) { on(i, 'change', calc); });
    on(resetBtn, 'click', function () { inputs.forEach(function (i) { i.checked = false; }); calc(); });
    on(sendBtn, 'click', function () {
      var lines = root._lines || [];
      if (!lines.length) {
        var list = q('.calc-items', root);
        if (list && motionOK) { list.classList.remove('calc-shake'); void list.offsetWidth; list.classList.add('calc-shake'); }
        showToast('Сначала выберите услуги');
        return;
      }
      var text = 'Здравствуйте! Пишу с сайта' + (cfg.name ? ' «' + cfg.name + '»' : '') + '.\nХочу записаться:\n' + lines.map(function (l) { return '• ' + l.n + (money ? ' — ' + fmtMoney(l.p) : ''); }).join('\n') + (money ? '\nИтого: ' + fmtMoney(root._sum) : '') + '\nПодскажите, пожалуйста, удобное время.';
      root._lastText = text;
      sendText(text);
    });
    calc();
  });

  /* ---------- rails (reviews, sliders) ---------- */
  qa('[data-rail]').forEach(function (root) {
    var track = q('.rail-track', root);
    if (!track) return;
    var prev = q('[data-rail-prev]', root), next = q('[data-rail-next]', root);
    var dotsBox = q('.rail-dots', root);
    var cards = qa('.review, .rail-item', track);
    var dots = [];
    function step() {
      var c = cards[0];
      return c ? c.getBoundingClientRect().width + 16 : track.clientWidth * 0.8;
    }
    function go(dir) { track.scrollBy({ left: dir * step(), behavior: motionOK ? 'smooth' : 'auto' }); }
    on(prev, 'click', function () { go(-1); });
    on(next, 'click', function () { go(1); });
    if (dotsBox && cards.length) {
      cards.forEach(function (c, i) {
        var d = document.createElement('button'); d.type = 'button'; d.className = 'rail-dot'; d.setAttribute('aria-label', 'Отзыв ' + (i + 1));
        on(d, 'click', function () { track.scrollTo({ left: i * step(), behavior: motionOK ? 'smooth' : 'auto' }); });
        dotsBox.appendChild(d); dots.push(d);
      });
      var update = function () {
        var i = Math.round(track.scrollLeft / step());
        i = Math.max(0, Math.min(cards.length - 1, i));
        dots.forEach(function (d, j) { d.classList.toggle('is-on', j === i); });
      };
      on(track, 'scroll', function () { requestAnimationFrame(update); }, { passive: true });
      update();
    }
    // drag with mouse
    var down = false, startX = 0, startL = 0, moved = false;
    on(track, 'pointerdown', function (e) {
      if (e.pointerType !== 'mouse') return;
      down = true; moved = false; startX = e.clientX; startL = track.scrollLeft; track.classList.add('is-drag');
    });
    on(window, 'pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - startX;
      if (Math.abs(dx) > 4) moved = true;
      track.scrollLeft = startL - dx;
    });
    on(window, 'pointerup', function () { if (!down) return; down = false; track.classList.remove('is-drag'); });
    on(track, 'click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    // autoplay
    if (root.hasAttribute('data-rail-auto') && motionOK) {
      var pause = 0;
      function tick() {
        if (Date.now() < pause || document.hidden) return;
        var max = track.scrollWidth - track.clientWidth - 8;
        if (track.scrollLeft >= max) track.scrollTo({ left: 0, behavior: 'smooth' });
        else go(1);
      }
      setInterval(tick, 5600);
      on(root, 'pointerenter', function () { pause = Date.now() + 14000; });
      on(root, 'touchstart', function () { pause = Date.now() + 14000; }, { passive: true });
    }
  });

  /* ---------- accordion ---------- */
  qa('[data-acc]').forEach(function (root) {
    var items = qa('.acc-item', root);
    items.forEach(function (item) {
      var btn = q('.acc-q', item);
      if (!btn) return;
      btn.setAttribute('aria-expanded', item.classList.contains('is-open') ? 'true' : 'false');
      on(btn, 'click', function () {
        var wasOpen = item.classList.contains('is-open');
        items.forEach(function (o) {
          o.classList.remove('is-open');
          var b = q('.acc-q', o); if (b) b.setAttribute('aria-expanded', 'false');
        });
        if (!wasOpen) { item.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); }
      });
    });
  });

  /* ---------- lightbox ---------- */
  var lbItems = qa('[data-lb]');
  if (lbItems.length) {
    var lb = document.createElement('div');
    lb.className = 'lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Просмотр фото');
    lb.innerHTML = '<button class="lb-close" type="button" aria-label="Закрыть">×</button><button class="lb-btn lb-prev" type="button" aria-label="Предыдущее фото"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button><img class="lb-img" alt="" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"><button class="lb-btn lb-next" type="button" aria-label="Следующее фото"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg></button><div class="lb-cap"></div><div class="lb-count"></div>';
    body.appendChild(lb);
    var lbImg = q('.lb-img', lb), lbCap = q('.lb-cap', lb), lbCount = q('.lb-count', lb);
    var cur = 0, lastFocus = null;
    function fullSrc(it) {
      var f = it.getAttribute('data-full');
      if (f) return f;
      var img = q('img', it); if (!img) return '';
      return img.getAttribute('data-full') || img.currentSrc || img.src;
    }
    function show(i) {
      cur = (i + lbItems.length) % lbItems.length;
      var it = lbItems[cur];
      lbImg.src = fullSrc(it);
      lbImg.alt = it.getAttribute('data-cap') || '';
      lbCap.textContent = it.getAttribute('data-cap') || '';
      lbCount.textContent = (cur + 1) + ' / ' + lbItems.length;
      var nx = lbItems[(cur + 1) % lbItems.length], pv = lbItems[(cur - 1 + lbItems.length) % lbItems.length];
      [nx, pv].forEach(function (x) { var im = new Image(); im.src = fullSrc(x); });
    }
    function open(i) { lastFocus = document.activeElement; show(i); lb.classList.add('is-open'); body.classList.add('is-locked'); setMenu(false); q('.lb-close', lb).focus(); }
    function close() { lb.classList.remove('is-open'); body.classList.remove('is-locked'); if (lastFocus && lastFocus.focus) lastFocus.focus(); }
    lbItems.forEach(function (it, i) {
      it.setAttribute('tabindex', '0'); it.setAttribute('role', 'button');
      on(it, 'click', function () { open(i); });
      on(it, 'keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(i); } });
    });
    on(q('.lb-close', lb), 'click', close);
    on(q('.lb-prev', lb), 'click', function (e) { e.stopPropagation(); show(cur - 1); });
    on(q('.lb-next', lb), 'click', function (e) { e.stopPropagation(); show(cur + 1); });
    on(lb, 'click', function (e) { if (e.target === lb || e.target === lbImg) close(); });
    on(document, 'keydown', function (e) {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') show(cur - 1);
      if (e.key === 'ArrowRight') show(cur + 1);
    });
    var tx0 = null;
    on(lb, 'touchstart', function (e) { tx0 = e.touches[0].clientX; }, { passive: true });
    on(lb, 'touchend', function (e) { if (tx0 === null) return; var dx = e.changedTouches[0].clientX - tx0; if (Math.abs(dx) > 44) show(cur + (dx < 0 ? 1 : -1)); tx0 = null; }, { passive: true });
  }

  /* ---------- booking form ---------- */
  qa('form[data-book]').forEach(function (form) {
    var nameI = q('[name="name"]', form), phoneI = q('[name="phone"]', form);
    var dateI = q('[name="date"]', form), timeI = q('[name="time"]', form), commentI = q('[name="comment"]', form);
    var err = q('[data-err]', form), ok = q('[data-ok]', form), okText = q('[data-ok-text]', form);
    var okLink = q('[data-ok-link]', form), okCopy = q('[data-ok-copy]', form);
    var lastText = '';
    function digits(s) { return (s || '').replace(/\D/g, ''); }
    function service() { var r = q('input[name="bf-service"]:checked', form); return r ? r.value : ''; }
    function fmtDate(v) {
      if (!v) return '';
      var p = v.split('-'); if (p.length !== 3) return v;
      var d = new Date(+p[0], +p[1] - 1, +p[2]);
      try { return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', weekday: 'short' }); } catch (e) { return v; }
    }
    // phone mask-ish
    on(phoneI, 'input', function () {
      phoneI.classList.remove('is-error');
      var d = digits(phoneI.value);
      if (d.length > 11) d = d.slice(0, 11);
      if (phoneI.value.trim().charAt(0) === '+' || d.length > 0) {
        var out = '';
        if (d.length === 0) { out = ''; }
        else {
          var cc = d.startsWith('8') ? '7' + d.slice(1) : d;
          if (cc.length <= 10 && !d.startsWith('7') && !d.startsWith('8')) cc = '7' + cc;
          if (cc.length > 11) cc = cc.slice(0, 11);
          out = '+' + cc.slice(0, 1);
          if (cc.length > 1) out += ' (' + cc.slice(1, 4);
          if (cc.length >= 4) out += ') ' + cc.slice(4, 7);
          if (cc.length >= 7) out += '-' + cc.slice(7, 9);
          if (cc.length >= 9) out += '-' + cc.slice(9, 11);
        }
        if (document.activeElement === phoneI) phoneI.value = out;
      }
    });
    on(nameI, 'input', function () { nameI.classList.remove('is-error'); });
    on(form, 'submit', function (e) {
      e.preventDefault();
      var name = nameI.value.trim(), phone = digits(phoneI.value);
      var bad = null;
      nameI.classList.toggle('is-error', name.length < 2);
      phoneI.classList.toggle('is-error', phone.length < 10);
      if (name.length < 2) bad = 'Пожалуйста, укажите имя — хотя бы 2 буквы.';
      else if (phone.length < 10) bad = 'Проверьте номер телефона — нужно 10–11 цифр.';
      if (bad) { if (err) { err.textContent = bad; err.classList.add('is-show'); } if (name.length < 2) nameI.focus(); else phoneI.focus(); return; }
      if (err) err.classList.remove('is-show');
      var lines = ['Здравствуйте! Пишу с сайта' + (cfg.name ? ' «' + cfg.name + '»' : '') + '.'];
      var svc = service();
      lines.push('Хочу записаться' + (svc ? ' — ' + svc : '') + '.');
      lines.push('Имя: ' + name);
      lines.push('Телефон: ' + phoneI.value.trim());
      if (dateI && dateI.value) lines.push('Желаемая дата: ' + fmtDate(dateI.value));
      if (timeI && timeI.value) lines.push('Удобное время: ' + timeI.value);
      if (commentI && commentI.value.trim()) lines.push('Комментарий: ' + commentI.value.trim());
      lines.push('Подскажите, пожалуйста, что свободно.');
      lastText = lines.join('\n');
      var isTg = cfg.cta === 'tg' && cfg.tg;
      sendText(lastText);
      if (ok) {
        ok.classList.add('is-show');
        if (okText) okText.textContent = isTg ? 'Текст уже скопирован. Открылся чат Telegram — вставьте сообщение (Ctrl+V или долгое нажатие) и отправьте.' : 'Открылся WhatsApp с готовым сообщением — останется нажать «Отправить». Если окно не открылось, нажмите кнопку ниже. Текст сообщения уже скопирован.';
        if (okLink) {
          okLink.href = isTg ? cfg.tg : ('https://wa.me/' + (cfg.wa || '') + '?text=' + encodeURIComponent(lastText));
          okLink.textContent = isTg ? 'Открыть Telegram' : 'Открыть WhatsApp';
        }
      }
    });
    on(okCopy, 'click', function () { copyText(lastText); showToast('Текст скопирован'); });
  });

  /* ---------- pick service from widgets ---------- */
  qa('[data-pick]').forEach(function (el) {
    on(el, 'click', function () {
      var v = el.getAttribute('data-pick');
      qa('form[data-book] input[name="bf-service"]').forEach(function (r) { r.checked = (r.value === v); });
    });
  });

  /* ---------- copy buttons ---------- */
  qa('[data-copy]').forEach(function (btn) {
    on(btn, 'click', function () {
      var src = document.getElementById(btn.getAttribute('data-copy'));
      if (!src) return;
      copyText(src.textContent.trim());
      showToast('Скопировано');
    });
  });

  /* ---------- hero parallax + tilt (desktop, fine pointer) ---------- */
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (motionOK && fine) {
    qa('.hero').forEach(function (hero) {
      var main = q('.hv-main', hero), stamp = q('.stamp', hero), badges = qa('.hv-badge', hero);
      var raf = null, tx = 0, ty = 0;
      function apply() {
        raf = null;
        if (main) main.style.transform = 'translate3d(' + (-tx * 10).toFixed(2) + 'px,' + (-ty * 10).toFixed(2) + 'px,0)';
        if (stamp) stamp.style.transform = 'translate3d(' + (tx * 16).toFixed(2) + 'px,' + (ty * 16).toFixed(2) + 'px,0)';
        badges.forEach(function (b, i) { b.style.transform = 'translate3d(' + (tx * (i ? -8 : 8)).toFixed(2) + 'px,' + (ty * (i ? -6 : 6)).toFixed(2) + 'px,0)'; });
      }
      on(hero, 'pointermove', function (e) {
        var r = hero.getBoundingClientRect();
        tx = (e.clientX - r.left) / r.width - 0.5;
        ty = (e.clientY - r.top) / r.height - 0.5;
        if (!raf) raf = requestAnimationFrame(apply);
      });
      on(hero, 'pointerleave', function () { tx = 0; ty = 0; if (!raf) raf = requestAnimationFrame(apply); });
    });
    qa('[data-tilt]').forEach(function (el) {
      on(el, 'pointermove', function (e) {
        if (e.pointerType === 'touch') return;
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transition = 'transform .18s linear';
        el.style.transform = 'perspective(720px) rotateY(' + (x * 12).toFixed(2) + 'deg) rotateX(' + (-y * 12).toFixed(2) + 'deg)';
      });
      on(el, 'pointerleave', function () { el.style.transition = 'transform .6s cubic-bezier(.2,.7,.2,1)'; el.style.transform = ''; });
    });
  }

  /* ---------- year ---------- */
  qa('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- expose helpers for per-site scripts ---------- */
  window.MT = { q: q, qa: qa, on: on, fmtMoney: fmtMoney, sendText: sendText, copyText: copyText, showToast: showToast, motionOK: motionOK };
})();
