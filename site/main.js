/* Diamond Coat Detailing. Loaded in the head so the "js" class lands
   before first paint. Everything else waits for the DOM. */

document.documentElement.classList.add("js");

(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function onReady(fn) {
    if (document.readyState !== "loading") {
      fn();
    } else {
      document.addEventListener("DOMContentLoaded", fn);
    }
  }

  /* Mobile nav */
  function initNav() {
    var button = document.querySelector(".nav-toggle");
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

    window.matchMedia("(min-width: 860px)").addEventListener("change", function () {
      setOpen(false);
    });
  }

  /* On-page anchors: smooth unless reduced motion, and move focus to the target */
  function samePage(url) {
    var strip = function (path) {
      return path.replace(/index\.html$/, "");
    };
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

  /* Light scroll reveal. Does nothing under reduced motion. */
  function initReveal() {
    if (reduceMotion.matches || !("IntersectionObserver" in window)) {
      return;
    }

    var items = document.querySelectorAll("[data-reveal]");
    if (!items.length) {
      return;
    }

    document.documentElement.classList.add("reveal-on");

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -6% 0px" });

    items.forEach(function (item) {
      observer.observe(item);
    });
  }

  onReady(function () {
    initNav();
    initAnchors();
    initReveal();
  });
})();
