/*
  Diamond Coat Detailing — one script for the whole site.

  NO CONTACT FORM, NO BACKEND. Contact is tap-to-text (sms:+61480253451), tap-to-call
  (tel:+61480253451), mailto:diamondcoatdetails@gmail.com and the Facebook page link.
  Nothing on this site sends data anywhere.

  Motion is plain CSS transitions, the Web Animations API and two small canvas drawings, no library (the hero car is car3d.js). Under
  prefers-reduced-motion: reduce nothing moves: content is present, states change instantly.
*/
(function () {
  'use strict';

  var PHONE_DISPLAY = '0480 253 451';
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var EASE = 'cubic-bezier(.22, 1, .36, 1)';
  var still = function () { return reduceMotion.matches || !document.body.animate; };

  /* ---------- Header: deepen the glass once the page scrolls ---------- */
  var header = document.querySelector('.site-header');
  if (header) {
    var onHeaderScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
    onHeaderScroll();
    window.addEventListener('scroll', onHeaderScroll, { passive: true });
  }

  /* ---------- Nav pill: glides to the hovered or focused link, back to the current page on leave ---------- */
  var navList = document.querySelector('.site-nav ul');
  var pill = navList && navList.querySelector('.nav-pill');
  var wide = window.matchMedia('(min-width: 820px)');
  if (navList && pill) {
    var home = pill.parentElement;
    var glideTo = function (link) {
      if (!wide.matches) return;
      if (!link || link === home) { resetPill(); return; }
      pill.style.transform = 'translateX(' + (link.offsetLeft - home.offsetLeft) + 'px)';
      pill.style.width = link.offsetWidth + 'px';
      navList.classList.add('is-gliding');
    };
    var resetPill = function () {
      pill.style.transform = '';
      pill.style.width = '';
      navList.classList.remove('is-gliding');
    };
    navList.addEventListener('mouseover', function (e) { glideTo(e.target.closest('a')); });
    navList.addEventListener('mouseleave', resetPill);
    navList.addEventListener('focusin', function (e) { glideTo(e.target.closest('a')); });
    navList.addEventListener('focusout', function (e) { if (!navList.contains(e.relatedTarget)) resetPill(); });
    wide.addEventListener('change', resetPill);
  }

  /* ---------- Mobile nav: glass sheet; Escape, outside click and link click close it ---------- */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    var label = toggle.querySelector('.nav-toggle__text');
    var setNav = function (open, returnFocus) {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      if (label) label.textContent = open ? 'Close' : 'Menu';
      nav.classList.toggle('is-open', open);
      document.documentElement.classList.toggle('nav-open', open && !wide.matches); // the page behind stays put
      if (open) {
        var first = nav.querySelector('a');
        if (first) setTimeout(function () { first.focus(); }, still() ? 0 : 60);
      } else if (returnFocus) {
        toggle.focus();
      }
    };
    toggle.addEventListener('click', function () { setNav(toggle.getAttribute('aria-expanded') !== 'true', false); });
    document.addEventListener('click', function (e) {
      if (toggle.getAttribute('aria-expanded') !== 'true') return;
      if (!nav.contains(e.target) && !toggle.contains(e.target)) setNav(false, false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') setNav(false, true);
    });
    nav.addEventListener('click', function (e) { if (e.target.closest('a') && !wide.matches) setNav(false, false); });
    wide.addEventListener('change', function () { setNav(false, false); });
  }

  /* ---------- Smooth scroll for on-page anchors (instant under reduced motion) ---------- */
  document.addEventListener('click', function (e) {
    var link = e.target.closest('a[href^="#"]');
    if (!link) return;
    var id = link.getAttribute('href').slice(1);
    var target = id && document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'start' });
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  });

  /* ---------- Scroll reveals: sections fade and rise, list items follow in a stagger ---------- */
  var revealables = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
  document.querySelectorAll('[data-stagger]').forEach(function (list) {
    Array.prototype.forEach.call(list.children, function (child, i) { child.style.setProperty('--d', String(i)); });
  });
  if (!still() && 'IntersectionObserver' in window && revealables.length) {
    document.documentElement.classList.add('motion-ok');
    var revealEl = function (el) { el.classList.add('is-visible'); io.unobserve(el); };
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { if (entry.isIntersecting) revealEl(entry.target); });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    revealables.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.9 && r.bottom > 0) requestAnimationFrame(function () { el.classList.add('is-visible'); });
      else io.observe(el);
    });
    // a jump past a section (End key, anchor link) never fires the observer: show anything above the fold line too
    var ticking = false;
    var sweep = function () {
      ticking = false;
      var left = 0;
      revealables.forEach(function (el) {
        if (el.classList.contains('is-visible')) return;
        if (el.getBoundingClientRect().top < window.innerHeight) revealEl(el); else left++;
      });
      if (!left) window.removeEventListener('scroll', onRevealScroll);
    };
    var onRevealScroll = function () { if (!ticking) { ticking = true; requestAnimationFrame(sweep); } };
    window.addEventListener('scroll', onRevealScroll, { passive: true });
  }

  /* ---------- Click-to-text: sms: on touch, copy-the-number on desktop ---------- */
  var isDesktop = !window.matchMedia('(pointer: coarse)').matches && window.innerWidth >= 820;

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      document.body.removeChild(ta);
      if (ok) resolve(); else reject(new Error('copy refused'));
    });
  }

  if (isDesktop) {
    document.querySelectorAll('[data-sms]').forEach(function (btn) {
      var lab = btn.querySelector('.btn__label');
      var num = btn.querySelector('.btn__num');
      var note = document.getElementById(btn.dataset.note || 'sr-status');
      var desktopLabel = 'Text us: ' + PHONE_DISPLAY;
      if (lab) lab.textContent = desktopLabel;
      if (num) num.hidden = true;
      btn.setAttribute('title', 'Copy ' + PHONE_DISPLAY + ' to text from your phone');
      var timer;
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        btn.style.minWidth = btn.offsetWidth + 'px'; // lock the width so nothing jumps
        copyText(PHONE_DISPLAY.replace(/\s/g, '')).then(function () {
          if (lab) lab.textContent = 'Copied ' + PHONE_DISPLAY;
          if (note) note.textContent = 'Number copied. Text it from your phone.';
        }, function () {
          if (note) note.textContent = 'Couldn’t copy. The number is ' + PHONE_DISPLAY + '.';
        });
        clearTimeout(timer);
        timer = setTimeout(function () {
          if (lab) lab.textContent = desktopLabel;
          if (note) note.textContent = '';
          btn.style.minWidth = '';
        }, 2200);
      });
    });
  }

  /* ---------- Pill switch: booking modes (tabs with arrow keys) ---------- */
  document.querySelectorAll('[data-switch]').forEach(function (wrap) {
    var track = wrap.querySelector('[role="tablist"]');
    var tabs = Array.prototype.slice.call(wrap.querySelectorAll('[role="tab"]'));
    var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });
    var select = function (i, focus) {
      tabs.forEach(function (t, j) {
        var on = i === j;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        panels[j].classList.toggle('is-active', on);
        panels[j].setAttribute('aria-hidden', String(!on));
      });
      track.style.setProperty('--i', String(i));
      if (focus) tabs[i].focus();
    };
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(i, false); });
      t.addEventListener('keydown', function (e) {
        var n = tabs.length, k = e.key, next = null;
        if (k === 'ArrowRight') next = (i + 1) % n;
        else if (k === 'ArrowLeft') next = (i - 1 + n) % n;
        else if (k === 'Home') next = 0;
        else if (k === 'End') next = n - 1;
        if (next !== null) { e.preventDefault(); select(next, true); }
      });
    });
    select(0, false);
    wrap.classList.add('is-ready');
  });

  /* ---------- Gallery filter: pill switch + the grid reflows smoothly (FLIP) ---------- */
  var gallery = document.querySelector('.gallery');
  var filterGroup = document.querySelector('[data-filter-group]');
  var filterStatus = document.getElementById('filter-status');
  if (gallery && filterGroup) {
    var fButtons = Array.prototype.slice.call(filterGroup.querySelectorAll('[data-filter]'));
    var items = Array.prototype.slice.call(gallery.children);
    var running = [];

    var apply = function (cat, idx) {
      fButtons.forEach(function (b, j) { b.setAttribute('aria-pressed', String(j === idx)); });
      filterGroup.style.setProperty('--i', String(idx));
      var keep = function (li) { return cat === 'all' || li.dataset.cat === cat; };
      running.forEach(function (a) { a.cancel(); });
      running = [];

      var layout = function () {
        var first = new Map();
        items.forEach(function (li) { if (!li.hidden) first.set(li, li.getBoundingClientRect()); });
        items.forEach(function (li) { li.hidden = !keep(li); });
        if (still()) return;
        items.forEach(function (li) {
          if (li.hidden) return;
          var a = first.get(li), b = li.getBoundingClientRect();
          var anim = a
            ? li.animate([{ transform: 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px)' }, { transform: 'none' }], { duration: 600, easing: EASE })
            : li.animate([{ opacity: 0, transform: 'scale(.92)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: 80, easing: EASE, fill: 'backwards' });
          running.push(anim);
        });
      };

      var leaving = items.filter(function (li) { return !li.hidden && !keep(li); });
      if (still() || !leaving.length) { layout(); }
      else {
        var outs = leaving.map(function (li) {
          return li.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.94)' }], { duration: 200, easing: EASE, fill: 'forwards' });
        });
        running = running.concat(outs);
        Promise.all(outs.map(function (a) { return a.finished; })).then(function () {
          outs.forEach(function (a) { a.cancel(); });
          layout();
        }, function () { /* cancelled by a newer click */ });
      }
      var count = items.filter(keep).length;
      if (filterStatus) filterStatus.textContent = 'Showing ' + count + (count === 1 ? ' photo' : ' photos') + '.';
    };

    fButtons.forEach(function (b, i) {
      b.addEventListener('click', function () { if (b.getAttribute('aria-pressed') !== 'true') apply(b.dataset.filter, i); });
    });
  }

  /* ---------- Lightbox (work.html): fades in, glides between photos, traps focus ---------- */
  var lightbox = document.getElementById('lightbox');
  var thumbs = Array.prototype.slice.call(document.querySelectorAll('[data-lightbox]'));

  if (lightbox && thumbs.length) {
    var lbImg = lightbox.querySelector('.lightbox__img');
    var lbCap = lightbox.querySelector('.lightbox__caption');
    var lbCount = lightbox.querySelector('.lightbox__count');
    var lbClose = lightbox.querySelector('.lb-close');
    var lbPrev = lightbox.querySelector('.lb-prev');
    var lbNext = lightbox.querySelector('.lb-next');
    var list = thumbs;
    var current = 0;
    var opener = null;
    var outside = Array.prototype.slice.call(document.querySelectorAll('body > *:not(#lightbox)'));

    var visibleThumbs = function () { return thumbs.filter(function (t) { return !t.closest('li').hidden; }); };

    var paint = function () {
      var t = list[current];
      var img = t.querySelector('img');
      lbImg.src = t.dataset.full || img.currentSrc || img.src;
      lbImg.alt = img.alt;
      lbImg.width = Number(t.dataset.w) || img.naturalWidth;
      lbImg.height = Number(t.dataset.h) || img.naturalHeight;
      lbCap.textContent = img.alt;
      lbCount.textContent = 'Photo ' + (current + 1) + ' of ' + list.length;
    };

    var show = function (i, dir) {
      current = (i + list.length) % list.length;
      if (still() || !dir) { paint(); return; }
      lbImg.classList.add('is-swapping');
      setTimeout(function () {
        paint();
        var reveal = function () {
          lbImg.classList.remove('is-swapping');
          lbImg.animate([{ transform: 'translateX(' + (dir * 24) + 'px)' }, { transform: 'none' }], { duration: 450, easing: EASE });
        };
        if (lbImg.complete) reveal(); else lbImg.addEventListener('load', reveal, { once: true });
      }, 180);
    };

    var open = function (trigger) {
      opener = trigger;
      list = visibleThumbs();
      show(list.indexOf(trigger), 0);
      lightbox.hidden = false;
      document.body.classList.add('lightbox-open');
      outside.forEach(function (el) { el.setAttribute('inert', ''); });
      requestAnimationFrame(function () { requestAnimationFrame(function () { lightbox.classList.add('is-open'); }); });
      lbClose.focus();
    };

    var close = function () {
      lightbox.classList.remove('is-open');
      document.body.classList.remove('lightbox-open');
      outside.forEach(function (el) { el.removeAttribute('inert'); });
      var done = function () { lightbox.hidden = true; };
      if (still()) done(); else setTimeout(done, 350);
      if (opener) opener.focus();
    };

    thumbs.forEach(function (t) { t.addEventListener('click', function () { open(t); }); });
    lbClose.addEventListener('click', close);
    lbPrev.addEventListener('click', function () { show(current - 1, -1); });
    lbNext.addEventListener('click', function () { show(current + 1, 1); });
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox || e.target.classList.contains('lightbox__stage')) close();
    });
    lightbox.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key === 'ArrowRight') { e.preventDefault(); show(current + 1, 1); return; }
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(current - 1, -1); return; }
      if (e.key === 'Tab') { // focus trap
        var f = [lbClose, lbPrev, lbNext];
        var idx = f.indexOf(document.activeElement);
        e.preventDefault();
        f[e.shiftKey ? (idx <= 0 ? f.length - 1 : idx - 1) : (idx === f.length - 1 ? 0 : idx + 1)].focus();
      }
    });
  }

  /* ---------- Two ways: the steps light up once the card is on screen ---------- */
  var waysBox = document.querySelector('.ways');
  if (waysBox && 'IntersectionObserver' in window) {
    var wio = new IntersectionObserver(function (en) {
      if (en[0].isIntersecting) { waysBox.classList.add('is-in'); wio.disconnect(); }
    }, { threshold: 0.35 });
    wio.observe(waysBox);
  } else if (waysBox) { waysBox.classList.add('is-in'); }

  /* ---------- Recent work: a slideshow that moves on its own and scrolls by hand ----------
     Moves one photo every 3.2 s while on screen. Pauses while you point at it, touch it, drag it, scroll it or
     focus inside it, and picks up again a few seconds after you let go. The pause button stops it for good;
     under reduced motion it never moves on its own. */
  var reel = document.querySelector('[data-reel]');
  if (reel) {
    var track = reel.querySelector('[data-reel-track]');
    var fill = reel.querySelector('[data-reel-fill]');
    var playBtn = reel.querySelector('[data-reel-play]');
    var slides = Array.prototype.slice.call(track.children);
    var stepW = function () { return slides.length > 1 ? slides[1].offsetLeft - slides[0].offsetLeft : track.clientWidth; };
    var maxX = function () { return track.scrollWidth - track.clientWidth; };
    var go = function (dir) {
      var x = track.scrollLeft + dir * stepW();
      if (dir > 0 && track.scrollLeft >= maxX() - 4) x = 0;             // at the end, back to the start
      else if (dir < 0 && track.scrollLeft <= 4) x = maxX();
      track.scrollTo({ left: x, behavior: still() ? 'auto' : 'smooth' });
    };
    var progress = function () {
      var m = maxX();
      var vis = track.clientWidth / track.scrollWidth;
      var pos = m > 0 ? track.scrollLeft / m : 1;
      if (fill) fill.parentNode.style.setProperty('--reel-p', (vis + (1 - vis) * pos).toFixed(3));
    };
    track.addEventListener('scroll', progress, { passive: true });
    window.addEventListener('resize', progress);
    progress();

    var stopped = still(), hold = false, onScreen = false, resumeAt = 0, timer = 0;
    if (playBtn) {
      if (still()) playBtn.hidden = true;
      playBtn.addEventListener('click', function () {
        stopped = !stopped;
        playBtn.setAttribute('aria-pressed', String(stopped));
        playBtn.setAttribute('aria-label', stopped ? 'Play the slideshow' : 'Pause the slideshow');
      });
    }
    var nudge = function () { resumeAt = performance.now() + 5000; }; // you're steering: wait 5 s after you stop
    var tick = function () {
      if (!stopped && !hold && onScreen && !document.hidden && performance.now() > resumeAt) go(1);
    };
    var startTimer = function () { if (!timer && !still()) timer = setInterval(tick, 3200); };
    startTimer();
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { onScreen = en[0].isIntersecting; }, { threshold: 0.4 }).observe(track);
    else onScreen = true;

    reel.addEventListener('mouseenter', function () { hold = true; });
    reel.addEventListener('mouseleave', function () { hold = false; nudge(); });
    reel.addEventListener('focusin', function () { hold = true; });
    reel.addEventListener('focusout', function () { hold = false; nudge(); });
    ['wheel', 'touchstart', 'keydown'].forEach(function (ev) { track.addEventListener(ev, nudge, { passive: true }); });

    var prev = reel.querySelector('[data-reel-prev]'), next = reel.querySelector('[data-reel-next]');
    if (prev) prev.addEventListener('click', function () { nudge(); go(-1); });
    if (next) next.addEventListener('click', function () { nudge(); go(1); });

    // drag with a mouse (touch and trackpads scroll it natively)
    var down = false, moved = 0, startX = 0, startL = 0;
    track.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      down = true; moved = 0; startX = e.clientX; startL = track.scrollLeft; nudge();
    });
    window.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - startX; moved = Math.max(moved, Math.abs(dx));
      if (moved > 4) { reel.classList.add('is-dragging'); track.scrollLeft = startL - dx; }
    });
    window.addEventListener('pointerup', function () {
      if (!down) return;
      down = false; nudge();
      if (reel.classList.contains('is-dragging')) {
        reel.classList.remove('is-dragging');
        var i = Math.round(track.scrollLeft / stepW());
        track.scrollTo({ left: Math.min(maxX(), i * stepW()), behavior: 'smooth' });
      }
    });
    // a drag isn't a click: don't open the work page when you let go of a drag
    track.addEventListener('click', function (e) { if (moved > 6) { e.preventDefault(); moved = 0; } }, true);
  }

  /* ---------- The menu: pointing at or tabbing to a row shows its photo in the panel beside the list ---------- */
  var menu = document.querySelector('[data-menu]');
  var view = document.querySelector('[data-menu-view]');
  if (menu && view) {
    var rows = Array.prototype.slice.call(menu.querySelectorAll('.menu__row'));
    var shots = Array.prototype.slice.call(view.querySelectorAll('picture'));
    var pick = function (i) {
      rows.forEach(function (r, j) { r.classList.toggle('is-current', i === j); });
      shots.forEach(function (sh, j) { sh.classList.toggle('is-on', i === j); });
    };
    rows.forEach(function (row, i) {
      row.addEventListener('mouseenter', function () { row.style.setProperty('--row-w', row.offsetWidth + 'px'); pick(i); });
      row.addEventListener('focus', function () { pick(i); });
    });
    pick(0);
  }

  /* ---------- The polish: scroll drives the pad across the panel ---------- */
  var polish = document.querySelector('[data-polish]');
  if (polish && !still()) {
    var panel = polish.querySelector('.polish__panel');
    var pCur = 0.03, pGoal = 0.03, pRaf = 0;
    var setP = function (v) {
      panel.style.setProperty('--p', v.toFixed(4));
      panel.style.setProperty('--py', (50 + Math.sin(v * Math.PI * 3) * 20).toFixed(2) + '%');
    };
    var pTick = function () {
      pRaf = 0;
      pCur += (pGoal - pCur) * 0.12;
      setP(pCur);
      if (Math.abs(pGoal - pCur) > 0.0005) pRaf = requestAnimationFrame(pTick);
    };
    var pMeasure = function () {
      var r = polish.getBoundingClientRect();
      var span = polish.offsetHeight - window.innerHeight;
      var k = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 1;
      pGoal = 0.03 + Math.min(1, Math.max(0, (k - 0.06) / 0.82)) * 0.97;
      if (!pRaf) pRaf = requestAnimationFrame(pTick);
    };
    setP(pCur);
    var pNear = false;
    new IntersectionObserver(function (en) { pNear = en[0].isIntersecting; if (pNear) pMeasure(); }, { rootMargin: '200px 0px' }).observe(polish);
    window.addEventListener('scroll', function () { if (pNear) pMeasure(); }, { passive: true });
    window.addEventListener('resize', pMeasure);
  }

  /* ---------- The phone: a two-way text conversation plays out when it comes into view ----------
     The customer's messages type themselves out; each reply shows a typing indicator first.
     Every bubble keeps its place in the layout from the start, so nothing jumps. */
  document.querySelectorAll('[data-thread]').forEach(function (thread) {
    var bubbles = Array.prototype.slice.call(thread.querySelectorAll('.bubble'));
    if (!bubbles.length || still() || !('IntersectionObserver' in window)) return;
    var texts = bubbles.map(function (b) { return b.textContent; });
    var lock = function () {
      bubbles.forEach(function (b, i) {
        if (!b.classList.contains('bubble--out') || b.classList.contains('is-done')) return;
        var shown = b.textContent;
        b.style.width = ''; b.style.minHeight = ''; b.textContent = texts[i];
        b.style.width = b.offsetWidth + 'px'; b.style.minHeight = b.offsetHeight + 'px';
        b.textContent = shown;
      });
    };
    bubbles.forEach(function (b) { b.classList.add('is-waiting'); if (b.classList.contains('bubble--out')) b.textContent = ''; });
    lock();
    window.addEventListener('resize', lock);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(lock);
    var play = function (i) {
      if (i >= bubbles.length) return;
      var b = bubbles[i];
      if (b.classList.contains('bubble--out')) {
        b.classList.remove('is-waiting');
        b.classList.add('is-typing');
        var n = 0, text = texts[i];
        var step = function () {
          n += 1 + (Math.random() < 0.3 ? 1 : 0);
          b.textContent = text.slice(0, n);
          if (n < text.length) { setTimeout(step, 22 + Math.random() * 36); return; }
          b.classList.remove('is-typing');
          b.classList.add('is-done');
          b.style.width = ''; b.style.minHeight = '';
          setTimeout(function () { play(i + 1); }, 650);
        };
        setTimeout(step, 250);
      } else {
        b.classList.add('is-dots');
        b.classList.remove('is-waiting');
        setTimeout(function () {
          b.classList.remove('is-dots');
          b.classList.add('is-done');
          setTimeout(function () { play(i + 1); }, 900);
        }, 1300);
      }
    };
    var tio = new IntersectionObserver(function (en) {
      if (!en[0].isIntersecting) return;
      tio.disconnect();
      setTimeout(function () { play(0); }, 400);
    }, { threshold: 0.45 });
    tio.observe(thread);
  });

  /* ---------- Footer year ---------- */
  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = String(new Date().getFullYear()); });
})();
