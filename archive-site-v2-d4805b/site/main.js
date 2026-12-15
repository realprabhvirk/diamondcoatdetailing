/* Diamond Coat Detailing
   Loaded in the head so "js" and "motion" land before first paint.
   Every effect is plain JS and CSS. With reduced motion, or without JS,
   the page shows its finished state and nothing moves. */

(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  var motionOK = !reduceMotion.matches && "IntersectionObserver" in window;

  root.classList.add("js");
  if (motionOK) {
    root.classList.add("motion");
  }

  function $(sel, ctx) {
    return (ctx || document).querySelector(sel);
  }

  function $$(sel, ctx) {
    return Array.prototype.slice.call((ctx || document).querySelectorAll(sel));
  }

  function clamp(v, min, max) {
    return Math.min(max, Math.max(min, v));
  }

  function onReady(fn) {
    if (document.readyState !== "loading") {
      fn();
    } else {
      document.addEventListener("DOMContentLoaded", fn);
    }
  }

  /* ---------- Header: solid once scrolled ---------- */
  function initHeader() {
    function update() {
      root.classList.toggle("is-scrolled", window.scrollY > 12);
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
  }

  /* ---------- Desktop nav: a pill slides to the hovered link ---------- */
  function initNavPill() {
    var nav = $(".site-nav");
    var list = nav && $("ul", nav);
    if (!list) {
      return;
    }
    var pill = document.createElement("span");
    pill.className = "nav-pill";
    pill.setAttribute("aria-hidden", "true");
    nav.insertBefore(pill, list);

    var links = $$("a", list);
    var current = $("a[aria-current='page']", list);

    function moveTo(link) {
      if (!link) {
        pill.style.setProperty("--pill-w", "0px");
        return;
      }
      var box = nav.getBoundingClientRect();
      var r = link.getBoundingClientRect();
      pill.style.setProperty("--pill-x", r.left - box.left + "px");
      pill.style.setProperty("--pill-w", r.width + "px");
    }

    links.forEach(function (a) {
      a.addEventListener("pointerenter", function (e) {
        if (e.pointerType === "mouse") {
          moveTo(a);
        }
      });
      a.addEventListener("focus", function () {
        moveTo(a);
      });
      a.addEventListener("blur", function () {
        moveTo(current);
      });
    });
    list.addEventListener("pointerleave", function () {
      moveTo(current);
    });

    function place() {
      moveTo(current);
    }
    place();
    root.classList.add("has-pill");
    window.addEventListener("resize", place);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(place);
    }
  }

  /* ---------- Mobile menu ---------- */
  function initMenu() {
    var button = $(".nav-toggle");
    var nav = document.getElementById("site-nav");
    if (!button || !nav) {
      return;
    }
    button.hidden = false;

    function isOpen() {
      return button.getAttribute("aria-expanded") === "true";
    }

    function setOpen(open) {
      button.setAttribute("aria-expanded", open ? "true" : "false");
      nav.classList.toggle("is-open", open);
    }

    button.addEventListener("click", function () {
      setOpen(!isOpen());
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && isOpen()) {
        setOpen(false);
        button.focus();
      }
    });

    document.addEventListener("click", function (event) {
      if (isOpen() && !nav.contains(event.target) && !button.contains(event.target)) {
        setOpen(false);
      }
    });

    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) {
        setOpen(false);
      }
    });

    window.matchMedia("(min-width: 900px)").addEventListener("change", function () {
      setOpen(false);
    });
  }

  /* ---------- On-page anchors: smooth unless reduced motion, focus moves too ---------- */
  function samePage(url) {
    function strip(path) {
      return path.replace(/index\.html$/, "");
    }
    return strip(url.pathname) === strip(window.location.pathname);
  }

  function initAnchors() {
    document.addEventListener("click", function (event) {
      var link = event.target.closest("a[href*='#']");
      if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) {
        return;
      }
      var url = new URL(link.href, window.location.href);
      if (!samePage(url) || url.hash.length < 2) {
        return;
      }
      var target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (!target) {
        return;
      }
      event.preventDefault();
      target.scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth", block: "start" });
      if (!target.hasAttribute("tabindex")) {
        target.setAttribute("tabindex", "-1");
      }
      target.focus({ preventScroll: true });
      if (window.history && window.history.pushState) {
        window.history.pushState(null, "", url.hash);
      }
    });
  }

  /* ---------- Copy the number (handy on a computer, where sms: does nothing) ---------- */
  function initCopy() {
    $$(".copy-btn[data-copy]").forEach(function (btn) {
      var panel = btn.closest(".call-panel") || document;
      var status = $(".copy-status", panel);
      var label = btn.textContent;
      var timer;
      btn.hidden = false;

      function done(ok) {
        if (status) {
          status.textContent = ok ? "Number copied. Paste it into your phone or messages." : "Couldn't copy. The number is " + btn.getAttribute("data-copy") + ".";
        }
        if (ok) {
          btn.textContent = "Copied";
          clearTimeout(timer);
          timer = setTimeout(function () {
            btn.textContent = label;
          }, 2000);
        }
      }

      btn.addEventListener("click", function () {
        var text = btn.getAttribute("data-copy");
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () {
            done(true);
          }, function () {
            done(false);
          });
        } else {
          done(false);
        }
      });
    });
  }

  /* ---------- Motion ---------- */

  // Headings: each word rises out of a mask, one after another.
  function splitWords(el) {
    if (el.children.length) {
      return;
    }
    var words = el.textContent.trim().split(/\s+/);
    el.setAttribute("aria-label", el.textContent.trim());
    el.textContent = "";
    words.forEach(function (word, i) {
      var outer = document.createElement("span");
      var inner = document.createElement("span");
      outer.className = "w";
      outer.setAttribute("aria-hidden", "true");
      inner.className = "w__in";
      inner.textContent = word;
      inner.style.setProperty("--i", i);
      outer.appendChild(inner);
      el.appendChild(outer);
      if (i < words.length - 1) {
        el.appendChild(document.createTextNode(" "));
      }
    });
  }

  // Numbers count up from zero once, when they come into view.
  function countUp(el) {
    var to = parseFloat(el.getAttribute("data-count"));
    var decimals = Number(el.getAttribute("data-decimals") || 0);
    var start = null;
    var duration = 1600;
    function frame(t) {
      if (start === null) {
        start = t;
      }
      var p = clamp((t - start) / duration, 0, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = (to * eased).toFixed(decimals);
      if (p < 1) {
        requestAnimationFrame(frame);
      }
    }
    el.textContent = (0).toFixed(decimals);
    requestAnimationFrame(frame);
  }

  function initReveals() {
    $$("[data-hero]").forEach(function (el, i) {
      el.style.setProperty("--i", i);
    });

    $$(".split-words").forEach(splitWords);

    var once = new IntersectionObserver(function (entries) {
      var batch = 0;
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) {
          return;
        }
        var el = entry.target;
        el.style.setProperty("--d", batch * 0.12 + "s");
        batch += 1;
        el.classList.add("is-in");
        $$(".split-words", el).forEach(function (h) {
          h.classList.add("is-in");
        });
        if (el.matches(".split-words")) {
          el.classList.add("is-in");
        }
        once.unobserve(el);
      });
    }, { rootMargin: "0px 0px -10% 0px" });

    $$("[data-in], [data-card], .split-words").forEach(function (el) {
      once.observe(el);
    });

    var counts = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var el = entry.target;
          var inHero = el.closest(".hero");
          setTimeout(function () {
            countUp(el);
          }, inHero ? 900 : 200);
          counts.unobserve(el);
        }
      });
    });
    $$("[data-count]").forEach(function (el) {
      el.textContent = (0).toFixed(Number(el.getAttribute("data-decimals") || 0));
      counts.observe(el);
    });

    // The light sweep on buttons only runs while they are on screen.
    var live = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        entry.target.classList.toggle("is-live", entry.isIntersecting);
      });
    });
    $$(".btn-sheen").forEach(function (b) {
      live.observe(b);
    });
  }

  // Everything tied to scroll position runs in one animation frame.
  function initScroll() {
    var bar = document.createElement("div");
    bar.className = "scroll-progress";
    bar.setAttribute("aria-hidden", "true");
    document.body.appendChild(bar);

    var kinSection = $(".kin");
    var rows = $$("[data-kin]").map(function (row) {
      return { el: row, dir: Number(row.getAttribute("data-kin")), x: null };
    });
    var marks = $$(".kin__mark");
    var stepsWrap = $(".steps-wrap");
    var fill = stepsWrap && $(".steps__fill", stepsWrap);
    var steps = stepsWrap ? $$(".steps li", stepsWrap) : [];
    var ticking = false;
    var settling = false;

    function update() {
      ticking = false;
      var vh = window.innerHeight;
      var docH = document.documentElement.scrollHeight - vh;
      bar.style.setProperty("--progress", docH > 0 ? clamp(window.scrollY / docH, 0, 1) : 0);

      if (kinSection) {
        var r = kinSection.getBoundingClientRect();
        var p = clamp((vh - r.top) / (vh + r.height), 0, 1);
        settling = false;
        rows.forEach(function (row) {
          var target = row.dir < 0 ? -18 * p : -18 + 18 * p;
          row.x = row.x === null ? target : row.x + (target - row.x) * 0.12;
          if (Math.abs(target - row.x) > 0.01) {
            settling = true;
          }
          row.el.style.transform = "translate3d(" + row.x.toFixed(3) + "%,0,0)";
        });
        marks.forEach(function (m) {
          m.style.transform = "rotate(" + (p * 360).toFixed(1) + "deg)";
        });
      }

      if (stepsWrap) {
        var s = stepsWrap.getBoundingClientRect();
        var f = clamp((vh * 0.7 - s.top) / (s.height * 0.95), 0, 1);
        fill.style.setProperty("--fill", f.toFixed(3));
        steps.forEach(function (li) {
          li.classList.toggle("is-reached", li.getBoundingClientRect().top < vh * 0.7);
        });
      }

      if (settling) {
        request();
      }
    }

    function request() {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    }

    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    update();
  }

  // Buttons lean towards the pointer a little.
  function initMagnetic() {
    if (!finePointer.matches) {
      return;
    }
    $$("[data-magnetic]").forEach(function (btn) {
      btn.addEventListener("pointermove", function (e) {
        var r = btn.getBoundingClientRect();
        btn.style.setProperty("--mx", ((e.clientX - r.left - r.width / 2) * 0.22).toFixed(1) + "px");
        btn.style.setProperty("--my", ((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1) + "px");
      });
      btn.addEventListener("pointerleave", function () {
        btn.style.setProperty("--mx", "0px");
        btn.style.setProperty("--my", "0px");
      });
    });
  }

  // Cards tilt towards the pointer.
  function initTilt() {
    if (!finePointer.matches) {
      return;
    }
    $$(".card").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty("--ry", (((e.clientX - r.left) / r.width - 0.5) * 7).toFixed(2) + "deg");
        card.style.setProperty("--rx", (-((e.clientY - r.top) / r.height - 0.5) * 7).toFixed(2) + "deg");
      });
      card.addEventListener("pointerleave", function () {
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
      });
    });
  }

  // If reduced motion is switched on while the page is open, stop everything.
  function watchReduceMotion() {
    reduceMotion.addEventListener("change", function (e) {
      if (!e.matches) {
        return;
      }
      root.classList.remove("motion");
      $$("[data-kin], .kin__mark").forEach(function (el) {
        el.style.transform = "";
      });
      $$("[data-count]").forEach(function (el) {
        el.textContent = Number(el.getAttribute("data-count")).toFixed(Number(el.getAttribute("data-decimals") || 0));
      });
    });
  }

  onReady(function () {
    initHeader();
    initNavPill();
    initMenu();
    initAnchors();
    initCopy();
    if (motionOK) {
      initReveals();
      initScroll();
      initMagnetic();
      initTilt();
      watchReduceMotion();
    }
  });
})();
