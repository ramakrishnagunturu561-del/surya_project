/*!
 * animation-fix.js (v2 - GloCore Motion System)
 * Replicates https://glo.modeltheme.com/ animations across both .php and .html pages:
 *  - Dual-header clip-path reveal-ltr on section headings & footer CTA
 *  - Staggered Solaris card/box/QA/gallery scroll entrances
 *  - About Us scroll reveal + pop-in floating experience badge
 *  - Animated hero & badge number counters
 *  - Tilted orange infinite marquee ticker strip on homepage
 *  - Optional GSAP ScrollTrigger parallax on About Us image collage
 *  - Safety net & prefers-reduced-motion compliance
 */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function ready(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn);
    } else {
      fn();
    }
  }

  function observe(elements, onVisible, options) {
    if (!elements || !elements.length) { return; }
    if (typeof IntersectionObserver !== 'function' || reduceMotion) {
      Array.prototype.forEach.call(elements, function (el) { onVisible(el); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          onVisible(entry.target);
          io.unobserve(entry.target);
        }
      });
    }, options || { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

    Array.prototype.forEach.call(elements, function (el) { io.observe(el); });
  }

  /* 1) Elementor entrance animations (fadeInUp / fadeInLeft / fadeInRight ...) */
  function elementorEntrance() {
    var els = document.querySelectorAll('.elementor-invisible');
    observe(els, function (el) {
      var settings = {};
      try { settings = JSON.parse(el.getAttribute('data-settings') || '{}'); } catch (e) {}
      var name = settings._animation || settings.animation || '';
      var delay = parseInt(settings._animation_delay || settings.animation_delay || 0, 10) || 0;
      setTimeout(function () {
        el.classList.remove('elementor-invisible');
        if (name && name !== 'none') {
          el.classList.add('animated', name);
        }
      }, delay);
    });
  }

  /* 2) GloCore / MT "Solaris" entrance animation roots */
  function solarisEntrance() {
    var roots = document.querySelectorAll(
      '.mtfe-solaris-anim-root:not(.mtfe-solaris-anim-root--anim-none):not(.mtfe-solaris-anim-root--in-view)'
    );
    observe(roots, function (el) { el.classList.add('mtfe-solaris-anim-root--in-view'); });
  }

  /* 3) GloCore Dual-Header reveal-ltr (Footer CTA & any dual headers) */
  function dualHeaderReveal() {
    var headers = document.querySelectorAll('.mtfe-dual-header-wrapper');
    if (!headers.length) { return; }
    Array.prototype.forEach.call(headers, function (el) {
      if (!reduceMotion) {
        el.classList.remove('mtfe-dual-header--in-view');
      } else {
        el.classList.add('mtfe-dual-header--in-view');
      }
    });
    observe(headers, function (el) {
      el.classList.add('mtfe-dual-header--in-view');
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
  }

  /* 4) Section heading wipe reveals (.spes-title, .spes-quad-heading) */
  function headingWipeReveal() {
    var headings = document.querySelectorAll('.spes-title, .spes-quad-heading');
    if (!headings.length) { return; }
    Array.prototype.forEach.call(headings, function (el) {
      if (reduceMotion) {
        el.classList.add('spes-in-view');
      } else {
        el.classList.add('spes-anim-wipe');
      }
    });
    observe(headings, function (el) {
      el.classList.add('spes-in-view');
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.1 });
  }

  /* 5) Staggered card / box / QA / gallery entrance (Solaris pattern) */
  function staggeredCardReveal() {
    var groups = [
      '.spes-grid .spes-card',
      '.spes-grid .spes-box',
      '.spes-qa-grid .spes-qa-item',
      '.spes-grid .spes-g',
      '.spes-carousel-track .spes-work-slide',
      '.spes-contact-quad-grid > .spes-quad-col',
      '.spes-table-wrap'
    ];
    var targets = [];
    groups.forEach(function (selector) {
      var list = document.querySelectorAll(selector);
      Array.prototype.forEach.call(list, function (el, idx) {
        var staggerIdx = idx % 6;
        if (!reduceMotion) {
          el.classList.add('spes-anim-item');
          el.style.setProperty('--spes-stagger', (staggerIdx * 90) + 'ms');
        } else {
          el.classList.add('spes-in-view');
        }
        targets.push(el);
      });
    });

    observe(targets, function (el) {
      el.classList.add('spes-in-view');
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
  }

  /* 6) About Us reveal elements (.reveal, .reveal-badge) — re-trigger on scroll */
  function aboutUsReveal() {
    var container = document.querySelector('.mtfe-about-us');
    if (!container) { return; }
    var reveals = container.querySelectorAll('.reveal, .reveal-badge');
    if (!reveals.length) { return; }

    // If element starts below viewport, remove hardcoded .in-view so it animates on scroll
    if (!reduceMotion) {
      Array.prototype.forEach.call(reveals, function (el) {
        var rect = el.getBoundingClientRect();
        if (rect.top > window.innerHeight * 0.92) {
          el.classList.remove('in-view');
        }
      });
    }

    var pending = container.querySelectorAll('.reveal:not(.in-view), .reveal-badge:not(.in-view)');
    observe(pending, function (el) { el.classList.add('in-view'); }, {
      rootMargin: '0px 0px -60px 0px',
      threshold: 0.12
    });
  }

  /* 7) Animated Number Counters (26+, 6.6 MW, 32+ MW) */
  function animateCounter(el) {
    if (el.getAttribute('data-spes-counted')) { return; }
    el.setAttribute('data-spes-counted', '1');
    if (reduceMotion) { return; }

    var rawHtml = el.innerHTML;
    // Skip ratios like "24/7"
    if ((el.textContent || '').indexOf('/') !== -1) { return; }

    var match = rawHtml.match(/^\s*(\d+(?:\.\d+)?)([\s\S]*)$/);
    if (!match) { return; }

    var target = parseFloat(match[1]);
    var suffix = match[2] || '';
    var decimals = (match[1].indexOf('.') !== -1) ? (match[1].split('.')[1].length) : 0;
    var duration = 1200;
    var startTime = null;

    function step(ts) {
      if (!startTime) { startTime = ts; }
      var progress = Math.min((ts - startTime) / duration, 1);
      // easeOutExpo
      var eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      var value = (target * eased).toFixed(decimals);
      el.innerHTML = value + suffix;
      if (progress < 1) {
        window.requestAnimationFrame(step);
      } else {
        el.innerHTML = rawHtml;
      }
    }
    window.requestAnimationFrame(step);
  }

  function initCounters() {
    var counters = document.querySelectorAll('.spes-stat-num, .mtfe-about-us__badge-years');
    observe(counters, animateCounter, { rootMargin: '0px 0px -5% 0px', threshold: 0.2 });
  }

  /* 8) Inject Signature GloCore Tilted Orange Marquee Ribbon on Homepage */
  function injectMarqueeTicker() {
    var workSec = document.querySelector('.spes-work-sec');
    if (!workSec || document.querySelector('.spes-marquee-band')) { return; }

    var items = [
      'Operation & Maintenance',
      'Erection & Commissioning',
      'Major & Minor Overhauling',
      '26+ Years Experience',
      '100 kW to 6.6 MW Plants',
      '24/7 Breakdown Support'
    ];
    var groupHtml = items.map(function (t) {
      return '<span class="spes-marquee-item">' + t + '</span>';
    }).join('');

    var band = document.createElement('div');
    band.className = 'spes-marquee-band';
    band.setAttribute('aria-hidden', 'true');
    band.innerHTML =
      '<div class="spes-marquee-track">' +
        '<div class="spes-marquee-group">' + groupHtml + '</div>' +
        '<div class="spes-marquee-group">' + groupHtml + '</div>' +
      '</div>';

    if (workSec.parentNode) {
      workSec.parentNode.insertBefore(band, workSec);
    }
  }

  /* 9) Subtle GSAP ScrollTrigger Parallax (matching GloCore feel) */
  function initGsapParallax() {
    if (reduceMotion || typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') {
      return;
    }
    try {
      window.gsap.registerPlugin(window.ScrollTrigger);
      var img1 = document.querySelector('.mtfe-about-us__img-1');
      var img2 = document.querySelector('.mtfe-about-us__img-2');
      if (img1 && img2) {
        window.gsap.to(img1, {
          y: -26,
          ease: 'none',
          scrollTrigger: {
            trigger: '.mtfe-about-us',
            start: 'top bottom',
            end: 'bottom top',
            scrub: 1
          }
        });
        window.gsap.to(img2, {
          y: 22,
          ease: 'none',
          scrollTrigger: {
            trigger: '.mtfe-about-us',
            start: 'top bottom',
            end: 'bottom top',
            scrub: 1
          }
        });
      }
    } catch (e) {}
  }

  /* 10) Hide empty bullet points (blank <li> left over from the old site content) */
  function hideEmptyBullets() {
    var items = document.querySelectorAll('.elementor li, main li, .entry-content li, #content li, .spes-page li, .spes-list li');
    Array.prototype.forEach.call(items, function (li) {
      var text = (li.textContent || '').replace(/[\s\u00a0]+/g, '');
      if (!text && !li.querySelector('img, svg, i, a, iframe, video, input, button')) {
        li.style.display = 'none';
      }
    });
  }

  /* 11) Safety net: never leave any content hidden */
  function safetyNet() {
    setTimeout(function () {
      var stuck = document.querySelectorAll('.elementor-invisible');
      Array.prototype.forEach.call(stuck, function (el) {
        el.classList.remove('elementor-invisible');
      });
      var stuckAnim = document.querySelectorAll('.spes-anim-item:not(.spes-in-view), .spes-anim-wipe:not(.spes-in-view)');
      Array.prototype.forEach.call(stuckAnim, function (el) {
        var rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 1.15) {
          el.classList.add('spes-in-view');
        }
      });
      var stuckDual = document.querySelectorAll('.mtfe-dual-header-wrapper:not(.mtfe-dual-header--in-view)');
      Array.prototype.forEach.call(stuckDual, function (el) {
        var rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 1.15) {
          el.classList.add('mtfe-dual-header--in-view');
        }
      });
    }, 2200);
  }

  /* 12) Bulletproof Back-to-Top Arrow (.glocore-back-to-top) */
  function initBackToTop() {
    var btns = document.querySelectorAll('.glocore-back-to-top');
    if (!btns.length) { return; }
    var pageEl = document.getElementById('page');

    function getScrollY() {
      return Math.max(
        window.pageYOffset || 0,
        window.scrollY || 0,
        document.documentElement ? document.documentElement.scrollTop : 0,
        document.body ? document.body.scrollTop : 0,
        pageEl ? pageEl.scrollTop : 0
      );
    }

    function updateVisibility() {
      var y = getScrollY();
      Array.prototype.forEach.call(btns, function (btn) {
        btn.classList.remove('glocore-fade-out');
        if (y > 120) {
          btn.classList.add('spes-btt-show', 'glocore-is-visible');
        } else {
          btn.classList.remove('spes-btt-show');
        }
      });
    }

    function scrollAllToTop() {
      try {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (err) {
        window.scrollTo(0, 0);
      }
      if (document.scrollingElement) {
        try {
          document.scrollingElement.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (err2) {
          document.scrollingElement.scrollTop = 0;
        }
      }
      if (document.documentElement) { document.documentElement.scrollTop = 0; }
      if (document.body) { document.body.scrollTop = 0; }
      if (pageEl) {
        try {
          pageEl.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (err3) {
          pageEl.scrollTop = 0;
        }
      }
    }

    Array.prototype.forEach.call(btns, function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        scrollAllToTop();
      });
    });

    window.addEventListener('scroll', updateVisibility, { passive: true });
    document.addEventListener('scroll', updateVisibility, { passive: true, capture: true });
    if (document.body) {
      document.body.addEventListener('scroll', updateVisibility, { passive: true });
    }
    if (pageEl) {
      pageEl.addEventListener('scroll', updateVisibility, { passive: true });
    }
    updateVisibility();
  }

  ready(function () {
    injectMarqueeTicker();
    elementorEntrance();
    solarisEntrance();
    dualHeaderReveal();
    headingWipeReveal();
    staggeredCardReveal();
    aboutUsReveal();
    initCounters();
    hideEmptyBullets();
    initBackToTop();
    safetyNet();
  });

  window.addEventListener('load', function () {
    initGsapParallax();
    if (typeof window.gsap === 'undefined') {
      console.warn('[animation-fix] GSAP not loaded - CSS & IntersectionObserver fallbacks active.');
    }
  });
})();
