/*
  Diamond Coat Detailing. The booking pop-up.
  Any [data-book] link opens it (without JavaScript those links just go to the contact page).
  One question per screen, scrolled through like the rest of the site:
  name, car, service, day, time (spin the clock), where, number, then a preview of the text Jack gets.

  Sending: sendBooking() below is the only thing to change when the SMS provider is connected.
  Until then it's a demo: it waits a moment and resolves, and nothing leaves the page.
*/
(function () {
  'use strict';

  var SMS = {
    demo: true,       // set to false once the provider endpoint is live
    endpoint: null    // e.g. '/api/book': gets a JSON POST of the booking (see sendBooking)
  };
  var JACK = '0480 253 451';

  function sendBooking(booking) {
    if (SMS.demo || !SMS.endpoint) return new Promise(function (resolve) { setTimeout(resolve, 1500); });
    return fetch(SMS.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(booking)
    }).then(function (r) { if (!r.ok) throw new Error('Send failed: ' + r.status); return r; });
  }

  var triggers = document.querySelectorAll('[data-book]');
  if (!triggers.length || typeof HTMLDialogElement === 'undefined') return;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- Data ---------- */
  var CARS = [
    { v: 'Hatch', d: 'M16 56V47q1-6 13-8l28-2 25-17q5-3 13-3h40q9 0 15 8l15 15q10 2 10 10v6z' },
    { v: 'Sedan', d: 'M10 56V47q2-6 16-8l30-3 25-16q5-3 14-3h32q9 0 16 6l16 12 24 3q7 2 7 9v9z' },
    { v: 'SUV', d: 'M14 56V36q1-7 12-8l18-1 15-16q3-3 10-3h92q8 0 12 8l10 13q6 2 6 10v17z' },
    { v: 'Ute', d: 'M12 56V38q1-6 12-7l22-1 16-17q3-3 10-3h32q6 0 6 6v16h78v24z' },
    { v: 'Van / people mover', d: 'M14 56V22q0-13 14-13h122q10 0 17 8l17 17q4 2 4 10v12z' },
    { v: 'Sports car', d: 'M8 56v-8q2-6 18-8l40-4 30-14q6-2 16-2h20q12 1 24 10l20 8q16 2 16 10v8z' }
  ];
  var SERVICES = [
    { v: 'Wash & vac', p: 'from $59', t: 'Washed outside, vacuumed inside.' },
    { v: 'Exterior detail', p: 'from $79', t: 'Hand wash, wheels and hand wax.' },
    { v: 'Interior detail', p: 'from $99', t: 'Vacuumed, wiped down, stains lifted.' },
    { v: 'Full detail', p: 'from $159', t: 'Inside and out in one go.' },
    { v: 'Polish & scratch removal', p: 'price on a photo', t: 'Gloss back, swirls out.' }
  ];
  var STEPS = ['Name', 'Car', 'Service', 'Day', 'Time', 'Where', 'Number', 'Check'];
  var MIN_T = 7 * 60, MAX_T = 18 * 60; // the clock runs 7 am to 6 pm

  var state = { name: '', car: 'Hatch', service: '', day: null, time: 9 * 60, where: '', suburb: '', phone: '' };

  /* ---------- Helpers ---------- */
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // a question, split into words that rise into place one after another
  function question(text, accent, id) {
    var words = text.split(' ').map(function (w) { return '<span class="bk-w"><span>' + esc(w) + '</span></span>'; });
    if (accent) words.push('<span class="bk-w"><span><em>' + esc(accent) + '</em></span></span>');
    words = words.map(function (w, i) { return w.replace('<span class="bk-w">', '<span class="bk-w" style="--i:' + i + '">'); });
    return '<h2 class="bk-q"' + (id ? ' id="' + id + '"' : '') + '>' + words.join(' ') + '</h2>';
  }
  function fmtTime(m) {
    var h = Math.floor(m / 60), mm = m % 60, ap = h >= 12 ? 'pm' : 'am';
    var h12 = h % 12 || 12;
    return { hm: h12 + ':' + (mm < 10 ? '0' : '') + mm, ap: ap, full: h12 + ':' + (mm < 10 ? '0' : '') + mm + ' ' + ap };
  }
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var DAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function fmtDay(d) { return DAYS_LONG[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()]; }
  function phoneOK(p) { var n = p.replace(/[^\d]/g, ''); return n.length >= 9 && n.length <= 12; }
  function whereText() { return state.where === 'drop' ? 'Drop off at Victoria Point' : state.where === 'mobile' ? 'Mobile, ' + (state.suburb || '?') : ''; }
  function valid(i) {
    switch (i) {
      case 0: return state.name.trim().length > 0;
      case 1: return !!state.car;
      case 2: return !!state.service;
      case 3: return !!state.day;
      case 4: return state.time >= MIN_T && state.time <= MAX_T;
      case 5: return state.where === 'drop' || (state.where === 'mobile' && state.suburb.trim().length > 1);
      case 6: return phoneOK(state.phone);
      default: return STEPS.slice(0, 7).every(function (_, k) { return valid(k); });
    }
  }
  function message() {
    var first = state.name.trim().split(/\s+/)[0] || 'there';
    return 'Hi Jack, it’s ' + first + '. I’d like to book a ' + (state.service || '?') + '.\n' +
      'Car: ' + state.car + '\n' +
      'Day: ' + (state.day ? fmtDay(state.day) : '?') + '\n' +
      'Time: ' + fmtTime(state.time).full + '\n' +
      'Where: ' + (whereText() || '?') + '\n' +
      'My number: ' + (state.phone || '?');
  }

  /* ---------- Build the dialog ---------- */
  var dlg = el('dialog', 'bk');
  dlg.setAttribute('aria-labelledby', 'bk-q0');
  var arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function next(label) { return '<button class="bk-next" type="button" data-next><span>' + (label || 'Next') + '</span>' + arrow + '</button>'; }

  var cars = CARS.map(function (c, i) {
    return '<button class="bk-car" type="button" role="option" data-car="' + i + '" aria-selected="' + (i === 0) + '">' +
      '<svg viewBox="0 0 200 72" aria-hidden="true"><path class="bk-car__body" d="' + c.d + '"/>' +
      '<g class="bk-car__wheel"><circle cx="52" cy="56" r="12"/><circle cx="52" cy="56" r="4.5"/></g>' +
      '<g class="bk-car__wheel"><circle cx="152" cy="56" r="12"/><circle cx="152" cy="56" r="4.5"/></g>' +
      '<path class="bk-car__floor" d="M2 69h196"/></svg><span>' + esc(c.v) + '</span></button>';
  }).join('');

  var services = SERVICES.map(function (s, i) {
    return '<button class="bk-svc" type="button" aria-pressed="false" data-svc="' + i + '">' +
      '<span class="bk-svc__n">0' + (i + 1) + '</span><strong>' + esc(s.v) + '</strong><span class="bk-svc__t">' + esc(s.t) + '</span>' +
      '<span class="bk-svc__p">' + esc(s.p) + '</span></button>';
  }).join('');

  var days = '', today = new Date(); today.setHours(0, 0, 0, 0);
  for (var k = 0; k < 21; k++) {
    var d = new Date(today); d.setDate(today.getDate() + k);
    days += '<button class="bk-day" type="button" aria-pressed="false" data-day="' + k + '">' +
      '<span class="bk-day__w">' + (k === 0 ? 'Today' : k === 1 ? 'Tmrw' : DAYS[d.getDay()]) + '</span>' +
      '<strong>' + d.getDate() + '</strong><span class="bk-day__m">' + MONTHS[d.getMonth()] + '</span></button>';
  }

  var ticks = '', nums = '';
  for (var t = 0; t < 60; t++) {
    var big = t % 5 === 0;
    ticks += '<line x1="160" y1="' + (big ? 22 : 24) + '" x2="160" y2="' + (big ? 36 : 30) + '" transform="rotate(' + (t * 6) + ' 160 160)" class="' + (big ? 'is-big' : '') + '"/>';
  }
  for (var n = 1; n <= 12; n++) {
    var a = n * Math.PI / 6;
    nums += '<text x="' + (160 + Math.sin(a) * 104).toFixed(1) + '" y="' + (160 - Math.cos(a) * 104 + 7).toFixed(1) + '">' + n + '</text>';
  }

  dlg.innerHTML =
    '<div class="bk-top">' +
      '<img class="bk-top__logo" src="images/logo-diamond-coat.png" width="800" height="193" alt="Diamond Coat Detailing">' +
      '<span class="bk-top__count" aria-hidden="true"><b>01</b> / 0' + STEPS.length + '</span>' +
      '<button class="bk-close" type="button" aria-label="Close booking"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>' +
    '</div>' +
    '<div class="bk-bar" aria-hidden="true"><span></span></div>' +
    '<nav class="bk-rail" aria-label="Booking steps">' + STEPS.map(function (s, i) {
      return '<button type="button" data-go="' + i + '"><span class="bk-rail__dot"></span><span class="bk-rail__label">' + s + '</span></button>';
    }).join('') + '</nav>' +
    '<div class="bk-scroll">' +

      // 1. name
      '<section class="bk-step bk-step--name" data-step="0"><div class="bk-in">' +
        '<svg class="bk-gem" viewBox="0 0 200 160" aria-hidden="true"><path d="M40 10h120l36 40-96 104L4 50z M4 50h192 M70 10 52 50l48 104 48-104-18-40 M52 50l48-40 48 40"/></svg>' +
        '<p class="bk-eyebrow">Book a detail</p>' + question('What’s your', 'name?', 'bk-q0') +
        '<label class="bk-field"><span class="visually-hidden">Your name</span><input id="bk-name" type="text" autocomplete="given-name" autocapitalize="words" enterkeyhint="next" placeholder="First name" maxlength="40"><span class="bk-field__line"></span></label>' +
        '<p class="bk-hello" aria-live="polite"></p>' + next() +
      '</div></section>' +

      // 2. car
      '<section class="bk-step" data-step="1"><div class="bk-in bk-in--wide">' +
        '<p class="bk-eyebrow">Your car</p>' + question('What are we', 'detailing?') +
        '<div class="bk-carousel">' +
          '<button class="bk-nudge bk-nudge--prev" type="button" aria-label="Previous car type"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
          '<div class="bk-cars" role="listbox" aria-label="Car type" tabindex="0">' + cars + '</div>' +
          '<button class="bk-nudge bk-nudge--next" type="button" aria-label="Next car type"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
        '</div>' +
        '<p class="bk-hint">Swipe or use the arrows</p>' + next() +
      '</div></section>' +

      // 3. service
      '<section class="bk-step" data-step="2"><div class="bk-in bk-in--wide">' +
        '<p class="bk-eyebrow">The job</p>' + question('What does it', 'need?') +
        '<div class="bk-svcs" role="group" aria-label="Service">' + services + '</div>' + next() +
      '</div></section>' +

      // 4. day
      '<section class="bk-step" data-step="3"><div class="bk-in bk-in--wide">' +
        '<p class="bk-eyebrow">The day</p>' + question('Which', 'day?') +
        '<div class="bk-days" role="group" aria-label="Day">' + days + '</div>' +
        '<p class="bk-picked" data-day-label aria-live="polite">&nbsp;</p>' + next() +
      '</div></section>' +

      // 5. time
      '<section class="bk-step" data-step="4"><div class="bk-in bk-in--time">' +
        '<div class="bk-time-copy"><p class="bk-eyebrow">The time</p>' + question('What', 'time?') +
        '<p class="bk-time"><span data-time-hm>9:00</span><small data-time-ap>am</small></p>' +
        '<p class="bk-hint">Spin the clock. 7 am to 6 pm.</p>' + next() + '</div>' +
        '<div class="bk-clock" role="slider" tabindex="0" aria-label="Time" aria-valuemin="' + MIN_T + '" aria-valuemax="' + MAX_T + '" aria-valuenow="540" aria-valuetext="9:00 am">' +
          '<svg viewBox="0 0 320 320" aria-hidden="true">' +
            '<circle class="bk-clock__face" cx="160" cy="160" r="152"/>' +
            '<path class="bk-clock__trail" d=""/>' +
            '<g class="bk-clock__ticks">' + ticks + '</g><g class="bk-clock__nums">' + nums + '</g>' +
            '<g class="bk-clock__hour"><line x1="160" y1="172" x2="160" y2="92"/></g>' +
            '<g class="bk-clock__min"><line x1="160" y1="180" x2="160" y2="52"/><circle class="bk-clock__grip" cx="160" cy="52" r="15"/></g>' +
            '<circle class="bk-clock__cap" cx="160" cy="160" r="8"/>' +
          '</svg>' +
        '</div>' +
      '</div></section>' +

      // 6. where
      '<section class="bk-step" data-step="5"><div class="bk-in">' +
        '<p class="bk-eyebrow">Drop off or mobile</p>' + question('Where’s the', 'car?') +
        '<div class="bk-where" role="group" aria-label="Where">' +
          '<button class="bk-opt" type="button" aria-pressed="false" data-where="drop"><strong>Drop it off</strong><span>Victoria Point</span></button>' +
          '<button class="bk-opt" type="button" aria-pressed="false" data-where="mobile"><strong>Come to me</strong><span>Anywhere in the Redlands</span></button>' +
        '</div>' +
        '<label class="bk-field bk-field--sm bk-suburb"><span class="visually-hidden">Your suburb</span><input id="bk-suburb" type="text" autocomplete="address-level2" enterkeyhint="next" placeholder="Your suburb" maxlength="40"><span class="bk-field__line"></span></label>' +
        next() +
      '</div></section>' +

      // 7. number
      '<section class="bk-step" data-step="6"><div class="bk-in">' +
        '<p class="bk-eyebrow">So Jack can text you back</p>' + question('Your', 'number?') +
        '<label class="bk-field"><span class="visually-hidden">Your mobile number</span><input id="bk-phone" type="tel" inputmode="tel" autocomplete="tel" enterkeyhint="next" placeholder="04xx xxx xxx" maxlength="16"><span class="bk-field__line"></span></label>' +
        next('Check it') +
      '</div></section>' +

      // 8. check and send
      '<section class="bk-step bk-step--check" data-step="7"><div class="bk-in bk-in--check">' +
        '<div class="bk-check-copy"><p class="bk-eyebrow">Last look</p>' + question('All', 'good?') +
        '<dl class="bk-sum" data-sum></dl></div>' +
        '<div class="bk-send">' +
          '<div class="bk-phone">' +
            '<div class="bk-phone__bar"><img src="images/logo-mark.png" width="160" height="130" alt=""><span><strong>Jack</strong><small>Diamond Coat Detailing</small></span></div>' +
            '<div class="bk-phone__thread"><p class="bk-msg" data-msg></p><p class="bk-delivered" aria-hidden="true">Delivered</p></div>' +
          '</div>' +
          '<button class="bk-go" type="button" data-send><span>Send to Jack</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12l16-8-6 16-3-6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg></button>' +
          '<p class="bk-note" data-send-note aria-live="polite">' + (SMS.demo ? 'Demo: nothing is sent yet.' : 'Jack gets this as a text.') + '</p>' +
        '</div>' +
        '<div class="bk-done" hidden>' +
          '<svg class="bk-done__gem" viewBox="0 0 200 160" aria-hidden="true"><path d="M40 10h120l36 40-96 104L4 50z M4 50h192"/><path class="bk-done__tick" d="M66 72l24 24 46-46"/></svg>' +
          '<h2 class="bk-q bk-done__q" tabindex="-1">Sent to <em>Jack.</em></h2>' +
          '<p data-done-text></p>' +
          '<button class="bk-next" type="button" data-close-done><span>Done</span></button>' +
        '</div>' +
      '</div></section>' +

    '</div>';
  document.body.appendChild(dlg);

  /* ---------- Element refs ---------- */
  var scroller = dlg.querySelector('.bk-scroll');
  var steps = Array.prototype.slice.call(dlg.querySelectorAll('.bk-step'));
  var railBtns = Array.prototype.slice.call(dlg.querySelectorAll('[data-go]'));
  var countB = dlg.querySelector('.bk-top__count b');
  var bar = dlg.querySelector('.bk-bar span');
  var nameIn = dlg.querySelector('#bk-name'), hello = dlg.querySelector('.bk-hello');
  var suburbIn = dlg.querySelector('#bk-suburb'), phoneIn = dlg.querySelector('#bk-phone');
  var current = 0;

  /* ---------- Moving between steps ---------- */
  function go(i) {
    i = Math.max(0, Math.min(steps.length - 1, i));
    steps[i].scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' });
    var f = steps[i].querySelector('input:not([hidden]), .bk-cars, .bk-svc, .bk-day, .bk-clock, .bk-opt, [data-send]');
    if (f) setTimeout(function () { f.focus({ preventScroll: true }); }, still.matches ? 0 : 520);
  }
  function nudge(i) {
    var s = steps[i];
    s.classList.remove('is-nope'); void s.offsetWidth; s.classList.add('is-nope');
  }
  dlg.addEventListener('click', function (e) {
    var b = e.target.closest('[data-next]');
    if (b) { var i = +b.closest('.bk-step').dataset.step; if (valid(i)) go(i + 1); else nudge(i); return; }
    var g = e.target.closest('[data-go]');
    if (g) { go(+g.dataset.go); return; }
    var c = e.target.closest('[data-change]');
    if (c) go(+c.dataset.change);
  });
  function refresh() {
    steps.forEach(function (s, i) {
      var ok = valid(i);
      s.classList.toggle('is-valid', ok);
      railBtns[i].classList.toggle('is-done', ok && i < 7);
    });
    renderSummary();
  }

  // which step is on screen, and how far each one is from the middle (for the scroll-linked fade and lift)
  var raf = 0;
  function onScroll() {
    if (raf) return;
    raf = requestAnimationFrame(function () {
      raf = 0;
      var h = scroller.clientHeight || 1, top = scroller.scrollTop, best = 0, bestD = 9;
      steps.forEach(function (s, i) {
        var o = (s.offsetTop - top) / h;
        var a = Math.min(1, Math.abs(o));
        s.style.setProperty('--o', o.toFixed(3));
        s.style.setProperty('--a', a.toFixed(3));
        if (Math.abs(o) < bestD) { bestD = Math.abs(o); best = i; }
        if (Math.abs(o) < 0.45) s.classList.add('is-here');
      });
      if (best !== current) setCurrent(best);
      bar.style.transform = 'scaleX(' + ((top / Math.max(1, scroller.scrollHeight - h))).toFixed(4) + ')';
    });
  }
  function setCurrent(i) {
    current = i;
    countB.textContent = '0' + (i + 1);
    railBtns.forEach(function (b, k) { b.classList.toggle('is-current', k === i); if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    if (i === 7) renderSummary();
  }
  scroller.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- 1. Name: each new letter pops in ---------- */
  var shown = '';
  nameIn.addEventListener('input', function () {
    state.name = nameIn.value;
    var first = state.name.trim().split(/\s+/)[0] || '';
    if (!first) { hello.innerHTML = ''; shown = ''; refresh(); return; }
    var same = 0; while (same < first.length && same < shown.length && first[same] === shown[same]) same++;
    hello.innerHTML = 'Nice to meet you, <b>' + first.split('').map(function (ch, i) {
      return '<span class="' + (i >= same ? 'pop' : '') + '">' + esc(ch) + '</span>';
    }).join('') + '</b>.';
    shown = first;
    refresh();
  });

  /* ---------- 2. Car: a scrolling selector, the one in the middle is picked ---------- */
  var carList = dlg.querySelector('.bk-cars');
  var carBtns = Array.prototype.slice.call(carList.querySelectorAll('.bk-car'));
  var carRaf = 0;
  function carScroll() {
    if (carRaf) return;
    carRaf = requestAnimationFrame(function () {
      carRaf = 0;
      var mid = carList.scrollLeft + carList.clientWidth / 2, best = 0, bestD = 1e9;
      carBtns.forEach(function (b, i) {
        var c = b.offsetLeft + b.offsetWidth / 2, d = (c - mid) / b.offsetWidth;
        b.style.setProperty('--d', Math.max(-2.5, Math.min(2.5, d)).toFixed(3));
        b.style.setProperty('--ad', Math.min(2.5, Math.abs(d)).toFixed(3));
        if (Math.abs(d) < bestD) { bestD = Math.abs(d); best = i; }
      });
      carBtns.forEach(function (b, i) { b.setAttribute('aria-selected', String(i === best)); });
      if (state.car !== CARS[best].v) { state.car = CARS[best].v; refresh(); }
    });
  }
  function carTo(i, smooth) {
    i = Math.max(0, Math.min(carBtns.length - 1, i));
    var b = carBtns[i];
    carList.scrollTo({ left: b.offsetLeft + b.offsetWidth / 2 - carList.clientWidth / 2, behavior: smooth && !still.matches ? 'smooth' : 'auto' });
  }
  carList.addEventListener('scroll', carScroll, { passive: true });
  carList.addEventListener('click', function (e) { var b = e.target.closest('.bk-car'); if (b) carTo(+b.dataset.car, true); });
  carList.addEventListener('keydown', function (e) {
    var i = CARS.findIndex(function (c) { return c.v === state.car; });
    if (e.key === 'ArrowRight') { e.preventDefault(); carTo(i + 1, true); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); carTo(i - 1, true); }
  });
  dlg.querySelector('.bk-nudge--prev').addEventListener('click', function () { carTo(CARS.findIndex(function (c) { return c.v === state.car; }) - 1, true); });
  dlg.querySelector('.bk-nudge--next').addEventListener('click', function () { carTo(CARS.findIndex(function (c) { return c.v === state.car; }) + 1, true); });
  dragScroll(carList);
  dragScroll(dlg.querySelector('.bk-days'));

  // mouse users can drag the horizontal strips too (touch and trackpads already scroll them)
  function dragScroll(box) {
    var down = false, x0 = 0, s0 = 0, moved = false;
    box.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') return; down = true; moved = false; x0 = e.clientX; s0 = box.scrollLeft; box.classList.add('is-dragging'); });
    window.addEventListener('pointermove', function (e) { if (!down) return; var dx = e.clientX - x0; if (Math.abs(dx) > 4) moved = true; box.scrollLeft = s0 - dx; });
    window.addEventListener('pointerup', function () { if (!down) return; down = false; box.classList.remove('is-dragging'); });
    box.addEventListener('click', function (e) { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
  }

  /* ---------- 3. Service ---------- */
  var svcBtns = Array.prototype.slice.call(dlg.querySelectorAll('.bk-svc'));
  svcBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      svcBtns.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
      state.service = SERVICES[+b.dataset.svc].v;
      refresh();
      setTimeout(function () { if (current === 2) go(3); }, still.matches ? 0 : 650);
    });
  });

  /* ---------- 4. Day ---------- */
  var dayBtns = Array.prototype.slice.call(dlg.querySelectorAll('.bk-day'));
  var dayLabel = dlg.querySelector('[data-day-label]');
  dayBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      dayBtns.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
      var d = new Date(today); d.setDate(today.getDate() + +b.dataset.day);
      state.day = d;
      dayLabel.textContent = fmtDay(d);
      dayLabel.classList.remove('is-in'); void dayLabel.offsetWidth; dayLabel.classList.add('is-in');
      refresh();
    });
  });

  /* ---------- 5. Time: a clock you spin. Drag the hand round (or flick it), it settles on the quarter hour ---------- */
  var clock = dlg.querySelector('.bk-clock'), csvg = clock.querySelector('svg');
  var minHand = clock.querySelector('.bk-clock__min'), hourHand = clock.querySelector('.bk-clock__hour');
  var trail = clock.querySelector('.bk-clock__trail');
  var tHM = dlg.querySelector('[data-time-hm]'), tAP = dlg.querySelector('[data-time-ap]');
  var tf = state.time; // the hand's exact position in minutes, while it moves
  function drawClock(m, settle) {
    m = Math.max(MIN_T, Math.min(MAX_T, m));
    minHand.style.transform = 'rotate(' + ((m % 60) * 6) + 'deg)';
    hourHand.style.transform = 'rotate(' + (((m / 60) % 12) * 30) + 'deg)';
    // a faint arc from 12 to the minute hand, so the spin reads
    var ang = (m % 60) * 6 * Math.PI / 180, large = (m % 60) > 30 ? 1 : 0;
    trail.setAttribute('d', (m % 60) < 0.5 ? '' : 'M160 160 L160 8 A152 152 0 ' + large + ' 1 ' + (160 + Math.sin(ang) * 152).toFixed(1) + ' ' + (160 - Math.cos(ang) * 152).toFixed(1) + ' Z');
    var q = Math.round(m / 15) * 15;
    var f = fmtTime(q);
    if (tHM.textContent !== f.hm) { tHM.textContent = f.hm; tHM.classList.remove('tick'); void tHM.offsetWidth; tHM.classList.add('tick'); }
    tAP.textContent = f.ap;
    if (settle) {
      state.time = q;
      clock.setAttribute('aria-valuenow', String(q));
      clock.setAttribute('aria-valuetext', f.full);
      refresh();
    }
  }
  var spinning = false, lastAng = 0, vel = 0, lastT = 0, coast = 0;
  function angleAt(e) {
    var r = csvg.getBoundingClientRect();
    return Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))) * 180 / Math.PI;
  }
  clock.addEventListener('pointerdown', function (e) {
    cancelAnimationFrame(coast); spinning = true; lastAng = angleAt(e); lastT = performance.now(); vel = 0;
    clock.setPointerCapture(e.pointerId); clock.classList.add('is-spinning'); e.preventDefault();
  });
  clock.addEventListener('pointermove', function (e) {
    if (!spinning) return;
    var a = angleAt(e), da = a - lastAng;
    if (da > 180) da -= 360; if (da < -180) da += 360;
    var now = performance.now(), dm = da / 6; // a full turn of the minute hand is an hour
    tf = Math.max(MIN_T, Math.min(MAX_T, tf + dm));
    vel = dm / Math.max(8, now - lastT); lastAng = a; lastT = now;
    drawClock(tf, false);
  });
  function release() {
    if (!spinning) return;
    spinning = false; clock.classList.remove('is-spinning');
    if (still.matches || Math.abs(vel) < 0.02) return settle();
    var prev = performance.now();
    (function glide(now) {  // a flick keeps it turning, slowing down, then it settles
      var dt = now - prev; prev = now;
      tf = Math.max(MIN_T, Math.min(MAX_T, tf + vel * dt));
      vel *= Math.pow(0.994, dt);
      drawClock(tf, false);
      if (Math.abs(vel) > 0.01 && tf > MIN_T && tf < MAX_T) coast = requestAnimationFrame(glide); else settle();
    })(prev);
  }
  function settle() {
    var from = tf, to = Math.round(tf / 15) * 15, t0 = performance.now();
    if (still.matches) { tf = to; return drawClock(tf, true); }
    (function ease(now) {
      var k = Math.min(1, (now - t0) / 260), e = 1 - Math.pow(1 - k, 3);
      tf = from + (to - from) * e; drawClock(tf, k === 1);
      if (k < 1) coast = requestAnimationFrame(ease);
    })(t0);
  }
  clock.addEventListener('pointerup', release);
  clock.addEventListener('pointercancel', release);
  clock.addEventListener('keydown', function (e) {
    var step = { ArrowUp: 15, ArrowRight: 15, ArrowDown: -15, ArrowLeft: -15, PageUp: 60, PageDown: -60 }[e.key];
    if (e.key === 'Home') step = MIN_T - state.time; if (e.key === 'End') step = MAX_T - state.time;
    if (step == null) return;
    e.preventDefault();
    tf = Math.max(MIN_T, Math.min(MAX_T, state.time + step)); drawClock(tf, true);
  });

  /* ---------- 6. Where ---------- */
  var optBtns = Array.prototype.slice.call(dlg.querySelectorAll('.bk-opt'));
  var suburbBox = dlg.querySelector('.bk-suburb');
  optBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      optBtns.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
      state.where = b.dataset.where;
      suburbBox.classList.toggle('is-open', state.where === 'mobile');
      if (state.where === 'mobile') setTimeout(function () { suburbIn.focus({ preventScroll: true }); }, 250);
      refresh();
    });
  });
  suburbIn.addEventListener('input', function () { state.suburb = suburbIn.value; refresh(); });
  phoneIn.addEventListener('input', function () { state.phone = phoneIn.value; refresh(); });
  [nameIn, suburbIn, phoneIn].forEach(function (inp) {
    inp.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      var i = +inp.closest('.bk-step').dataset.step;
      if (valid(i)) go(i + 1); else nudge(i);
    });
  });

  /* ---------- 8. Check: the summary, the text itself, and send ---------- */
  var sum = dlg.querySelector('[data-sum]'), msg = dlg.querySelector('[data-msg]');
  function renderSummary() {
    var rows = [
      ['Name', state.name.trim(), 0], ['Car', state.car, 1], ['Service', state.service, 2],
      ['Day', state.day ? fmtDay(state.day) : '', 3], ['Time', fmtTime(state.time).full, 4],
      ['Where', valid(5) ? whereText() : '', 5], ['Number', state.phone.trim(), 6]
    ];
    sum.innerHTML = rows.map(function (r) {
      return '<div class="' + (r[1] ? '' : 'is-missing') + '"><dt>' + r[0] + '</dt><dd>' + (r[1] ? esc(r[1]) : 'Not set') + '</dd>' +
        '<button type="button" data-change="' + r[2] + '">' + (r[1] ? 'Change' : 'Add') + '<span class="visually-hidden"> ' + r[0].toLowerCase() + '</span></button></div>';
    }).join('');
    msg.textContent = message();
    sendBtn.disabled = !valid(7);
  }
  var sendBtn = dlg.querySelector('[data-send]'), sendNote = dlg.querySelector('[data-send-note]');
  var sendBox = dlg.querySelector('.bk-send'), copyBox = dlg.querySelector('.bk-check-copy'), done = dlg.querySelector('.bk-done');
  sendBtn.addEventListener('click', function () {
    if (!valid(7)) return;
    var booking = {
      name: state.name.trim(), phone: state.phone.trim(), car: state.car, service: state.service,
      date: state.day.getFullYear() + '-' + String(state.day.getMonth() + 1).padStart(2, '0') + '-' + String(state.day.getDate()).padStart(2, '0'),
      time: String(Math.floor(state.time / 60)).padStart(2, '0') + ':' + String(state.time % 60).padStart(2, '0'),
      where: state.where, suburb: state.where === 'mobile' ? state.suburb.trim() : '', message: message()
    };
    sendBtn.disabled = true; dlg.classList.add('is-sending');
    sendBtn.querySelector('span').textContent = 'Sending';
    sendBooking(booking).then(function () {
      dlg.classList.add('is-delivered');
      setTimeout(function () {
        copyBox.hidden = true; sendBox.hidden = true; done.hidden = false;
        dlg.querySelector('[data-done-text]').textContent = 'Jack will text you on ' + booking.phone + ' to confirm.' + (SMS.demo ? ' (Demo: nothing was actually sent.)' : '');
        dlg.querySelector('.bk-done__q').focus({ preventScroll: true });
      }, still.matches ? 0 : 1100);
    }, function () {
      dlg.classList.remove('is-sending');
      sendBtn.disabled = false; sendBtn.querySelector('span').textContent = 'Send to Jack';
      sendNote.textContent = 'That didn’t go through. Try again, or text Jack on ' + JACK + '.';
    });
  });

  /* ---------- Open and close: the pop-up grows out of the button that opened it ---------- */
  var opener = null;
  function reset() {
    state = { name: '', car: 'Hatch', service: '', day: null, time: 9 * 60, where: '', suburb: '', phone: '' };
    nameIn.value = suburbIn.value = phoneIn.value = ''; hello.innerHTML = ''; shown = '';
    svcBtns.concat(dayBtns, optBtns).forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
    suburbBox.classList.remove('is-open'); dayLabel.innerHTML = '&nbsp;';
    tf = state.time; drawClock(tf, true);
    copyBox.hidden = false; sendBox.hidden = false; done.hidden = true;
    dlg.classList.remove('is-sending', 'is-delivered');
    sendBtn.querySelector('span').textContent = 'Send to Jack';
    sendNote.textContent = SMS.demo ? 'Demo: nothing is sent yet.' : 'Jack gets this as a text.';
    steps.forEach(function (s) { s.classList.remove('is-here'); });
  }
  function open(from) {
    opener = from;
    if (!done.hidden) reset();
    document.documentElement.classList.add('bk-open');
    dlg.showModal();
    scroller.scrollTop = 0; carTo(CARS.findIndex(function (c) { return c.v === state.car; }), false);
    setCurrent(0); onScroll(); carScroll(); refresh();
    steps[0].classList.add('is-here');
    if (!still.matches && dlg.animate && from) {
      var r = from.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      var R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      dlg.animate([{ clipPath: 'circle(0px at ' + x + 'px ' + y + 'px)' }, { clipPath: 'circle(' + R + 'px at ' + x + 'px ' + y + 'px)' }],
        { duration: 620, easing: 'cubic-bezier(.7,0,.2,1)' });
    }
    setTimeout(function () { nameIn.focus({ preventScroll: true }); }, still.matches ? 0 : 560);
  }
  function close() {
    var finish = function () { dlg.close(); document.documentElement.classList.remove('bk-open'); if (opener) opener.focus({ preventScroll: true }); };
    if (still.matches || !dlg.animate || !opener) return finish();
    var r = opener.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    var R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    dlg.animate([{ clipPath: 'circle(' + R + 'px at ' + x + 'px ' + y + 'px)' }, { clipPath: 'circle(0px at ' + x + 'px ' + y + 'px)' }],
      { duration: 460, easing: 'cubic-bezier(.7,0,.2,1)' }).onfinish = finish;
  }
  dlg.querySelector('.bk-close').addEventListener('click', close);
  dlg.querySelector('[data-close-done]').addEventListener('click', close);
  dlg.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
  window.addEventListener('resize', function () { if (dlg.open) { onScroll(); carScroll(); } });

  Array.prototype.forEach.call(triggers, function (t) {
    t.setAttribute('aria-haspopup', 'dialog');
    t.addEventListener('click', function (e) { e.preventDefault(); open(t); });
  });
  drawClock(tf, true);
  if (location.hash === '#book') open(null);
})();
