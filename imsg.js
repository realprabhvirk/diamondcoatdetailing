/*
  Diamond Coat Detailing. The text conversation with Jack, on a phone.
  On the home page it's tied to scrolling: the section pins, the customer's message types itself into the
  field, sends, Jack's typing dots show, his reply lands, and so on, one beat per stretch of scroll.
  Scroll back up and it rewinds. Elsewhere (contact page) it plays once when it comes into view.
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
    var track = thread.closest('[data-imsg-track]');
    var pin = track && track.querySelector('[data-imsg-pin]');
    if (track) document.documentElement.classList.add('imsg-seq');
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
      bubbles.forEach(function (b, k) { b.classList.toggle('is-on', k < shown); });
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

    if (track && pin) {
      // scroll drives it
      var raf = 0;
      var measure = function () {
        raf = 0;
        var r = track.getBoundingClientRect(), span = track.offsetHeight - pin.offsetHeight;
        render(span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 1);
      };
      var onScroll = function () { if (!raf) raf = requestAnimationFrame(measure); };
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll);
      measure();
    } else {
      // plays once, about nine seconds, when it comes into view
      var io = new IntersectionObserver(function (en) {
        if (!en[0].isIntersecting) return;
        io.disconnect();
        var t0 = performance.now();
        (function step(now) {
          var p = Math.min(1, (now - t0) / 9000);
          render(p);
          if (p < 1) requestAnimationFrame(step);
        })(t0);
      }, { threshold: 0.45 });
      io.observe(phone);
    }
  });
})();
