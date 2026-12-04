// Mobile menu
document.getElementById('menuToggle').addEventListener('click', function () {
  document.getElementById('navLinks').classList.toggle('open');
});
document.querySelectorAll('#navLinks a').forEach(function (a) {
  a.addEventListener('click', function () {
    document.getElementById('navLinks').classList.remove('open');
  });
});

// Transparent nav over the hero; solid glass nav once scrolled past it.
(function () {
  var header = document.querySelector('header');
  var hero = document.querySelector('.hero');
  if (!header || !hero) return;
  header.classList.add('hero-mode');

  function headerHeight() { return header.offsetHeight || 80; }

  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        header.classList.toggle('hero-mode', entry.isIntersecting);
      });
    }, { rootMargin: '-' + headerHeight() + 'px 0px 0px 0px', threshold: 0 });
    observer.observe(hero);
  } else {
    window.addEventListener('scroll', function () {
      var past = window.scrollY > (hero.offsetHeight - headerHeight());
      header.classList.toggle('hero-mode', !past);
    }, { passive: true });
  }
})();

// Year
document.getElementById('year').textContent = new Date().getFullYear();

// Quote form — POST submission to the Cloudflare Worker endpoint.
// Config (endpoint + reCAPTCHA site key) comes from config.js.
var CFG = window.SITE_CONFIG || {};
var QUOTE_ENDPOINT = CFG.QUOTE_ENDPOINT;
var RECAPTCHA_SITE_KEY = CFG.RECAPTCHA_SITE_KEY;

// Load Google reCAPTCHA v3 (invisible — no puzzle, score-based) lazily:
// only when the user first interacts with the quote form, so its script
// stays off the initial page load entirely.
(function () {
  if (!RECAPTCHA_SITE_KEY || RECAPTCHA_SITE_KEY === 'YOUR_RECAPTCHA_V3_SITE_KEY') return;
  var form = document.getElementById('quoteForm');
  if (!form) return;
  var loaded = false;
  function loadRecaptcha() {
    if (loaded) return;
    loaded = true;
    var rc = document.createElement('script');
    rc.src = 'https://www.google.com/recaptcha/api.js?render=' + encodeURIComponent(RECAPTCHA_SITE_KEY);
    rc.async = true;
    rc.defer = true;
    document.head.appendChild(rc);
  }
  ['focusin', 'mouseenter', 'touchstart'].forEach(function (evt) {
    form.addEventListener(evt, loadRecaptcha, { once: true, passive: true });
  });
})();

function handleSubmit(e) {
  e.preventDefault();

  var form = document.getElementById('quoteForm');
  var btn = form.querySelector('button[type="submit"]');

  var status = document.getElementById('quoteStatus');
  if (!status) {
    status = document.createElement('p');
    status.id = 'quoteStatus';
    status.setAttribute('role', 'status');
    status.style.marginTop = '0.75rem';
    form.appendChild(status);
  }

  var payload = {
    name: form.name.value.trim(),
    email: form.email.value.trim(),
    phone: form.phone.value.trim(),
    interest: form.interest.value,
    message: form.message.value.trim()
  };

  var originalLabel = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Sending…';
  status.textContent = '';
  status.style.color = '';

  function fail(msg) {
    status.style.color = '#ff8a8a';
    status.textContent = msg || 'Sorry, something went wrong sending your message. Please try again or email directly.';
    btn.disabled = false;
    btn.textContent = originalLabel;
  }

  function send() {
    fetch(QUOTE_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
      .then(function (res) {
        if (!res.ok) throw new Error('Request failed with status ' + res.status);
        return res.text();
      })
      .then(function () {
        form.reset();
        status.style.color = '#5fd598';
        status.textContent = 'Thanks! Your message has been sent — I\'ll be in touch soon.';
        btn.disabled = false;
        btn.textContent = originalLabel;
      })
      .catch(function () { fail(); });
  }

  if (window.grecaptcha && RECAPTCHA_SITE_KEY && RECAPTCHA_SITE_KEY !== 'YOUR_RECAPTCHA_V3_SITE_KEY') {
    grecaptcha.ready(function () {
      grecaptcha.execute(RECAPTCHA_SITE_KEY, { action: 'quote' })
        .then(function (token) {
          payload.recaptchaToken = token;
          send();
        })
        .catch(function () { fail('Could not verify you are human. Please reload and try again.'); });
    });
  } else {
    send();
  }

  return false;
}

// Respect user preference for reduced motion across all JS-driven effects
var REDUCED_MOTION = window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Pinned sections (How It Works, Why Us) don't fit small screens — below
// this width the CSS unpins them into normal scrolling sections and each
// item fades up as it enters the viewport (same feel as the site's other
// reveals). Checked live (not once) so rotation/resize across the
// breakpoint behaves correctly.
var MOBILE_STATIC_MQ = window.matchMedia('(max-width: 860px)');

// Reveal-on-scroll helper for those unpinned mobile items: adds className
// to each element as it scrolls into view. Returns an object with a
// disconnect() so desktop mode can take back control of the classes.
function makeMobileReveal(items, className) {
  if (!('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add(className); });
    return { disconnect: function () {} };
  }
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add(className);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
  items.forEach(function (el) { observer.observe(el); });
  return { disconnect: function () { observer.disconnect(); } };
}

// Scroll reveal: sections, staggered grids, and any pre-marked elements
(function () {
  var revealEls = document.querySelectorAll('.reveal, .stagger, .drop-in');
  if (REDUCED_MOTION || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) { el.classList.add('in-view'); });
    return;
  }
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
  revealEls.forEach(function (el) { observer.observe(el); });
})();

// Hero parallax: content drifts up and fades as you scroll (Apple-style).
// Skipped on small screens — the downward drift would push the laptop
// under the next section and clip it.
(function () {
  if (REDUCED_MOTION) return;
  var hero = document.querySelector('.hero');
  var layout = document.querySelector('.hero-layout');
  var cue = document.querySelector('.scroll-cue');
  if (!hero || !layout) return;
  var ticking = false;
  function update() {
    if (window.innerWidth < 860) {
      layout.style.transform = '';
      layout.style.opacity = '';
      if (cue) cue.style.opacity = '';
      ticking = false;
      return;
    }
    var h = hero.offsetHeight || 1;
    var y = window.scrollY;
    var progress = Math.min(y / (h * 0.85), 1);
    layout.style.transform = 'translateY(' + (y * 0.28) + 'px)';
    layout.style.opacity = String(1 - progress * 1.1);
    if (cue) cue.style.opacity = String(Math.max(0, 1 - progress * 3));
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { requestAnimationFrame(update); ticking = true; }
  }, { passive: true });
  window.addEventListener('resize', function () {
    if (!ticking) { requestAnimationFrame(update); ticking = true; }
  }, { passive: true });
})();

// Count-up animation for stats (e.g. the 75% "Did You Know" figure)
(function () {
  var counters = document.querySelectorAll('[data-count]');
  if (!counters.length) return;
  if (REDUCED_MOTION || !('IntersectionObserver' in window)) return; // keep static text

  function animate(el) {
    var target = parseInt(el.getAttribute('data-count'), 10);
    if (isNaN(target)) return;
    var suffix = /%/.test(el.textContent) ? '%' : '';
    var duration = 1600;
    var start = null;
    function step(ts) {
      if (!start) start = ts;
      var t = Math.min((ts - start) / duration, 1);
      var eased = 1 - Math.pow(1 - t, 4); // ease-out quart
      el.textContent = Math.round(eased * target) + suffix;
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        animate(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });
  counters.forEach(function (el) { observer.observe(el); });
})();

// "Did You Know" fact: section pins on screen while scrolling reveals the
// text word-by-word; once fully revealed, the page scrolls on normally.
(function () {
  var stat = document.querySelector('.dyk-stat');
  var pinSpace = document.querySelector('.dyk-pin-space');
  if (!stat || !pinSpace) return;
  if (REDUCED_MOTION) return; // words stay fully visible via CSS fallback

  // Wrap each word in a span, keeping the counter span intact as one unit
  var words = [];
  Array.prototype.slice.call(stat.childNodes).forEach(function (node) {
    if (node.nodeType === 3) { // text node → split into word spans
      var frag = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach(function (part) {
        if (/^\s+$/.test(part) || part === '') {
          frag.appendChild(document.createTextNode(part));
        } else {
          var w = document.createElement('span');
          w.className = 'dyk-word';
          w.textContent = part;
          frag.appendChild(w);
          words.push(w);
        }
      });
      stat.replaceChild(frag, node);
    } else if (node.nodeType === 1) { // element (e.g. the 75% counter)
      node.classList.add('dyk-word');
      words.push(node);
    }
  });
  if (!words.length) return;

  var ticking = false;
  function update() {
    var rect = pinSpace.getBoundingClientRect();
    var vh = window.innerHeight || 1;
    // How far the user has scrolled through the pinned section (0 → 1)
    var total = pinSpace.offsetHeight - vh;
    var progress = total > 0 ? -rect.top / total : 1;
    progress = Math.min(Math.max(progress, 0), 1);
    // Finish the reveal at ~80% so the fully-lit fact holds for a beat
    // before the section unpins and the page moves on
    var reveal = Math.min(progress / 0.8, 1);
    var lit = Math.round(reveal * words.length);
    words.forEach(function (w, i) { w.classList.toggle('lit', i < lit); });
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { requestAnimationFrame(update); ticking = true; }
  }, { passive: true });
  window.addEventListener('resize', update, { passive: true });
  update();
})();

// "How It Works" timeline: section pins on screen while scrolling walks
// through the steps — only the active step's card is expanded; the rest
// stay as compact previews. Once the last step is done, the page moves on.
(function () {
  var timeline = document.querySelector('.timeline');
  var pinSpace = document.querySelector('.process-pin-space');
  if (!timeline || !pinSpace) return;
  var items = Array.prototype.slice.call(timeline.children);
  if (!items.length) return;
  if (REDUCED_MOTION) { // CSS fallback expands everything; mark all active
    items.forEach(function (li) { li.classList.add('active'); });
    return;
  }

  var current = -1;
  function setActive(idx) {
    if (idx === current) return;
    current = idx;
    items.forEach(function (li, i) { li.classList.toggle('active', i === idx); });
  }

  var ticking = false;
  var mobileReveal = null;
  function update() {
    if (MOBILE_STATIC_MQ.matches) { // unpinned on mobile: fade steps in on scroll
      if (!mobileReveal) mobileReveal = makeMobileReveal(items, 'active');
      current = -1; // force re-sync if resized back to desktop
      ticking = false;
      return;
    }
    if (mobileReveal) { mobileReveal.disconnect(); mobileReveal = null; }
    var rect = pinSpace.getBoundingClientRect();
    var vh = window.innerHeight || 1;
    // How far the user has scrolled through the pinned section (0 → 1)
    var total = pinSpace.offsetHeight - vh;
    var progress = total > 0 ? -rect.top / total : 1;
    progress = Math.min(Math.max(progress, 0), 1);
    // Last step finishes at ~90% so it holds for a beat before unpinning
    var idx = Math.min(Math.floor((progress / 0.9) * items.length), items.length - 1);
    setActive(idx);
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { requestAnimationFrame(update); ticking = true; }
  }, { passive: true });
  window.addEventListener('resize', update, { passive: true });
  update();
})();

// "Why Us" list: section pins on screen while scrolling reveals each
// point one-by-one; once all are revealed, the page scrolls on normally.
(function () {
  var list = document.querySelector('.why-list');
  var pinSpace = document.querySelector('.why-pin-space');
  if (!list || !pinSpace) return;
  var items = Array.prototype.slice.call(list.children);
  if (!items.length) return;
  if (REDUCED_MOTION) { // CSS fallback keeps items visible; ensure lit state
    items.forEach(function (li) { li.classList.add('lit'); });
    return;
  }

  var ticking = false;
  var mobileReveal = null;
  function update() {
    if (MOBILE_STATIC_MQ.matches) { // unpinned on mobile: fade points in on scroll
      if (!mobileReveal) mobileReveal = makeMobileReveal(items, 'lit');
      ticking = false;
      return;
    }
    if (mobileReveal) { mobileReveal.disconnect(); mobileReveal = null; }
    var rect = pinSpace.getBoundingClientRect();
    var vh = window.innerHeight || 1;
    // How far the user has scrolled through the pinned section (0 → 1)
    var total = pinSpace.offsetHeight - vh;
    var progress = total > 0 ? -rect.top / total : 1;
    progress = Math.min(Math.max(progress, 0), 1);
    // Finish the reveal at ~80% so the full list holds for a beat
    // before the section unpins and the page moves on
    var reveal = Math.min(progress / 0.8, 1);
    var lit = Math.round(reveal * items.length);
    items.forEach(function (li, i) { li.classList.toggle('lit', i < lit); });
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { requestAnimationFrame(update); ticking = true; }
  }, { passive: true });
  window.addEventListener('resize', update, { passive: true });
  update();
})();

// Showcase hero: curved, auto-scrolling, draggable carousel of client sites.
// Geometry is in 1440-wide design units: each card's width, edge heights and
// vertical centre come from its distance to the centre line, like looking at
// the inside of a cylinder. Cards are rounded quads drawn with clip-path.
(function () {
  var band = document.getElementById('scBand');
  var track = document.getElementById('scTrack');
  if (!band || !track) return;
  document.documentElement.classList.add('sc-js');

  var P = 196;         // pitch between card centres, in units
  var CX = 720;        // centre line of the 1440-unit frame
  var SPEED = -50;     // auto-scroll, units per second (right to left)

  var originals = Array.prototype.slice.call(track.querySelectorAll('.sc-card'));
  if (!originals.length) return;
  // At least 15 cards in the loop, rounded up to a whole number of sets so
  // the sites always repeat in the same order
  var N = Math.ceil(15 / originals.length) * originals.length;
  var L = N * P;       // loop length
  var cards = [];
  for (var i = 0; i < N; i++) {
    var el;
    if (i < originals.length) {
      el = originals[i];
    } else {
      el = originals[i % originals.length].cloneNode(true);
      el.setAttribute('aria-hidden', 'true');
      el.setAttribute('tabindex', '-1');
      track.appendChild(el);
    }
    cards.push({ el: el, tag: el.querySelector('.sc-tag'), hidden: false });
  }

  // Fade each screenshot in once it has loaded
  track.querySelectorAll('img').forEach(function (img) {
    function done() { img.classList.add('is-loaded'); }
    if (img.complete && img.naturalWidth) done();
    else { img.addEventListener('load', done); img.addEventListener('error', done); }
  });

  // ---- Measurements ----
  var u = 1, bandW = 0, leftU = 0, topU = 0;
  function measure() {
    bandW = band.clientWidth;
    var bandH = band.clientHeight;
    if (window.innerWidth <= 820) {
      u = Math.min(bandW / 640, bandH / 330);  // phone: 640-unit scale
      topU = 687 - bandH / (2 * u);
    } else {
      u = bandH / 420;                        // desktop: band is 420 units tall
      topU = 470;
    }
    leftU = CX - bandW / (2 * u);
    band.style.setProperty('--cu', u + 'px');
  }

  function f(n) { return Math.round(n * 10) / 10; }
  // Rounded quad: points are [TL, TR, BR, BL]
  function roundedPath(p, r) {
    var s = '';
    for (var k = 0; k < 4; k++) {
      var a = p[(k + 3) % 4], b = p[k], c = p[(k + 1) % 4];
      var v1x = a[0] - b[0], v1y = a[1] - b[1], v2x = c[0] - b[0], v2y = c[1] - b[1];
      var l1 = Math.sqrt(v1x * v1x + v1y * v1y) || 1, l2 = Math.sqrt(v2x * v2x + v2y * v2y) || 1;
      s += (k === 0 ? 'M' : 'L') + f(b[0] + v1x / l1 * r) + ' ' + f(b[1] + v1y / l1 * r) +
        ' Q' + f(b[0]) + ' ' + f(b[1]) + ' ' + f(b[0] + v2x / l2 * r) + ' ' + f(b[1] + v2y / l2 * r) + ' ';
    }
    return s + 'Z';
  }
  function norm(x) { return Math.min(Math.abs(x - CX) / 706, 1.6); }

  var offset = 0;
  function render() {
    var rightU = leftU + bandW / u;
    for (var i = 0; i < N; i++) {
      var c = cards[i];
      var t = ((i * P + offset) % L + L) % L - L / 2;
      var x = CX + t * (1 + 0.083 * (t / 706) * (t / 706));
      var d = norm(x);
      var w = 170 + 48 * d * d;
      var xl = x - w / 2, xr = x + w / 2;
      if (xr < leftU - 10 || xl > rightU + 10) {
        if (!c.hidden) { c.el.style.visibility = 'hidden'; c.hidden = true; }
        continue;
      }
      if (c.hidden) { c.el.style.visibility = ''; c.hidden = false; }
      var hl = 280 + 92 * Math.pow(norm(xl), 2.6);
      var hr = 280 + 92 * Math.pow(norm(xr), 2.6);
      var H = Math.max(hl, hr);
      var yc = 687 - 12 * d * d;
      var Wp = w * u, Hp = H * u;
      var pts = [
        [0, (H - hl) / 2 * u], [Wp, (H - hr) / 2 * u],
        [Wp, (H + hr) / 2 * u], [0, (H + hl) / 2 * u]
      ];
      var st = c.el.style;
      st.width = f(Wp) + 'px';
      st.height = f(Hp) + 'px';
      st.transform = 'translate3d(' + f((xl - leftU) * u) + 'px,' + f((yc - H / 2 - topU) * u) + 'px,0)';
      var clip = 'path("' + roundedPath(pts, 15 * u) + '")';
      st.clipPath = clip; st.webkitClipPath = clip;
      if (c.tag) {
        c.tag.style.bottom = f((H - Math.min(hl, hr)) / 2 * u + 12 * u) + 'px';
        c.tag.style.maxWidth = f(Wp - 24 * u) + 'px';
      }
    }
  }

  // ---- Animation loop (time-based) ----
  var vel = 0, dragging = false, visible = true, raf = 0, last = 0;
  function frame(now) {
    raf = 0;
    var dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    if (!dragging) {
      offset += ((REDUCED_MOTION ? 0 : SPEED) + vel) * dt;
      vel *= Math.pow(0.05, dt);              // momentum loses ~95% per second
      if (Math.abs(vel) < 1) vel = 0;
    }
    offset = ((offset % L) + L) % L;
    render();
    if (visible && (!REDUCED_MOTION || vel || dragging)) raf = requestAnimationFrame(frame);
    else last = 0;
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }

  // ---- Drag / fling ----
  var pid = null, startX = 0, lastX = 0, lastT = 0, moved = false;
  band.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pid = e.pointerId; startX = lastX = e.clientX; lastT = performance.now();
    moved = false; vel = 0;
  });
  band.addEventListener('pointermove', function (e) {
    if (e.pointerId !== pid) return;
    if (!dragging) {
      if (Math.abs(e.clientX - startX) < 6) return;
      dragging = true; moved = true;
      band.classList.add('is-dragging');
      try { band.setPointerCapture(pid); } catch (err) { /* ignore */ }
    }
    var now = performance.now();
    var dx = (e.clientX - lastX) / u;
    var dts = Math.max(now - lastT, 1) / 1000;
    offset += dx;                                // follows the pointer 1:1
    vel = Math.max(-4000, Math.min(4000, vel * 0.5 + (dx / dts) * 0.5));
    lastX = e.clientX; lastT = now;
    kick();
  });
  function endDrag(e) {
    if (e.pointerId !== pid) return;
    pid = null;
    if (dragging) {
      dragging = false;
      band.classList.remove('is-dragging');
      if (performance.now() - lastT > 120) vel = 0; // held still before letting go
      kick();
    }
  }
  band.addEventListener('pointerup', endDrag);
  band.addEventListener('pointercancel', endDrag);
  // A drag shouldn't count as a click on the card underneath
  band.addEventListener('click', function (e) {
    if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; }
  }, true);
  band.addEventListener('dragstart', function (e) { e.preventDefault(); });

  // ---- Lifecycle ----
  measure();
  render();
  window.addEventListener('resize', function () { measure(); render(); }, { passive: true });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (visible) kick();
    }).observe(band);
  }
  kick();

  // ---- One-time entrance ----
  if (REDUCED_MOTION || !band.animate) return;
  var ease = 'cubic-bezier(0.22, 1, 0.36, 1)';
  function enter(sel, keyframes, delay, duration, step) {
    document.querySelectorAll(sel).forEach(function (el, n) {
      el.animate(keyframes, { duration: duration, delay: delay + n * (step || 0), easing: ease, fill: 'backwards' });
    });
  }
  enter('.sc-badge', [{ opacity: 0, transform: 'scale(0.8)' }, { opacity: 1, transform: 'scale(1)' }], 80, 650);
  enter('.sc-line', [
    { opacity: 0, transform: 'translateY(40px)', filter: 'blur(12px)' },
    { opacity: 1, transform: 'translateY(0)', filter: 'blur(0px)' }
  ], 220, 950, 140);
  enter('.sc-sub', [{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'translateY(0)' }], 560, 800);
  enter('.sc-band', [{ opacity: 0, transform: 'translateY(90px)' }, { opacity: 1, transform: 'translateY(0)' }], 700, 1200);
  enter('.sc-cta', [{ opacity: 0, transform: 'scale(0.85)' }, { opacity: 1, transform: 'scale(1)' }], 1000, 700);
  enter('.sc-note', [{ opacity: 0 }, { opacity: 1 }], 1250, 700, 150);
  document.querySelectorAll('.sc-doodle path').forEach(function (p, n) {
    p.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }],
      { duration: 650, delay: 1150 + n * 110, easing: 'ease-out', fill: 'backwards' });
  });
})();

// 3D hero logo lives in logo3d.js (three.js extrusion + rotation)
