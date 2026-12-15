/*
  Diamond Coat Detailing. The text conversation with Jack, on a phone.
  Scroll down to it and it plays by itself: the customer's message types into the field, sends, Jack's
  typing dots show, his reply lands, and so on. Scroll up and it plays backwards the same way.
  With reduced motion, or without JavaScript, the whole conversation simply shows.
*/
(function () {
  'use strict';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  document.querySelectorAll('[data-imsg]').forEach(function (thread) {
    var phone = thread.closest('.iphone');
    var bubbles = Array.prototype.slice.call(thread.querySelectorAll('.imsg__b'));
    var texts = bubbles.map(function (b) { return b.textContent; });
    var isOut = bubbles.map(function (b) { return b.classList.contains('imsg__b--out'); });
    var typing = thread.querySelector('[data-imsg-typing]');
    var receipt = thread.querySelector('[data-imsg-receipt]');
    var draft = phone.querySelector('[data-imsg-draft]');
    var field = phone.querySelector('.imsg__field');
    phone.classList.add('is-live');

    // one stretch of the timeline per message: a sent one types out first (70%), then sends;
    // a reply shows the typing dots for the first half, then lands
    var A = 0.04, B = 0.9, seg = (B - A) / bubbles.length, last = -1;
    function render(p) {
      var shown = 0, text = '', dots = false;
      for (var i = 0; i < bubbles.length; i++) {
        var t = (p - (A + i * seg)) / seg;
        if (t >= (isOut[i] ? 0.8 : 0.5)) { shown = i + 1; continue; }
        if (t > 0) {
          if (isOut[i]) text = texts[i].slice(0, Math.round(texts[i].length * Math.min(1, t / 0.7)));
          else dots = true;
        }
        break;
      }
      var key = shown + '|' + text.length + '|' + dots;
      if (key === last) return;
      last = key;
      bubbles.forEach(function (b, k) {
        var on = k < shown, was = b.classList.contains('is-on');
        b.classList.toggle('is-on', on);
        if (was && !on) { // unsent: shrink back out instead of vanishing
          b.classList.add('is-leaving');
          setTimeout(function () { if (!b.classList.contains('is-on')) b.classList.remove('is-leaving'); }, 240);
        } else if (on) b.classList.remove('is-leaving');
      });
      draft.textContent = text;
      field.classList.toggle('has-draft', text.length > 0);
      // the receipt sits under the latest message sent: Delivered, then Read once Jack's on it
      var lo = -1;
      for (var k = 0; k < shown; k++) if (isOut[k]) lo = k;
      if (lo >= 0) {
        var read = dots || shown > lo + 1;
        receipt.textContent = read ? 'Read 9:4' + (2 + lo) + ' am' : 'Delivered';
        bubbles[lo].parentNode.insertBefore(receipt, bubbles[lo].nextSibling);
        receipt.classList.add('is-on');
      } else receipt.classList.remove('is-on');
      thread.appendChild(typing);
      typing.classList.toggle('is-on', dots);
    }
    render(0);

    // Plays by itself, about eight seconds. A scroll down while the phone is on screen starts it;
    // a scroll up plays it backwards at the same pace, back to an empty thread.
    var DUR = 8000, p = 0, goal = 0, raf = 0, prev = 0, lastY = window.scrollY;
    function tick(now) {
      var dt = prev ? Math.min(64, now - prev) : 16;
      prev = now;
      p = goal > p ? Math.min(goal, p + dt / DUR) : Math.max(goal, p - dt / DUR);
      render(p);
      raf = p === goal ? 0 : requestAnimationFrame(tick);
      if (!raf) prev = 0;
    }
    function go(g) { if (g === goal) return; goal = g; if (!raf) raf = requestAnimationFrame(tick); }
    function visible() {
      var r = phone.getBoundingClientRect();
      return r.bottom > innerHeight * 0.2 && r.top < innerHeight * 0.8;
    }
    window.addEventListener('scroll', function () {
      var y = window.scrollY, dy = y - lastY;
      if (Math.abs(dy) < 6) return;
      lastY = y;
      if (visible()) go(dy > 0 ? 1 : 0);
    }, { passive: true });
    // already on screen when the page opens (the contact page): just play it
    requestAnimationFrame(function () { if (visible()) go(1); });
  });
})();
