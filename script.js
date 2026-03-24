'use strict';
/* ============================================================
   ROYAL MULTI SPECIALITY HOSPITAL — Main Script
   ============================================================ */

// ── Safe DOM helpers ─────────────────────────────────────────
const qs  = (sel, ctx = document) => ctx.querySelector(sel);
const qsa = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
const $ = id => document.getElementById(id);


// ── Hero Slider ──────────────────────────────────────────────
(function initSlider() {
  const slides = qsa('.hero-slide');
  const dots   = qsa('.hero-dot');
  if (!slides.length) return;

  let current = 0;
  let timer   = null;

  function activate(index) {
    slides[current].classList.remove('active');
    dots[current]?.classList.remove('active');
    current = ((index % slides.length) + slides.length) % slides.length;
    slides[current].classList.add('active');
    dots[current]?.classList.add('active');
  }

  function startAuto() {
    clearInterval(timer);
    timer = setInterval(() => activate(current + 1), 5500);
  }

  // Expose for inline onclick attrs
  window.goToSlide = function(i) { activate(i); startAuto(); };
  window.changeSlide = function(dir) { activate(current + dir); startAuto(); };

  // Keyboard support for prev/next
  qsa('.hero-prev, .hero-next').forEach(btn => {
    btn.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); btn.click(); }
    });
  });

  startAuto();

  // Pause on tab focus within hero
  const hero = qs('.hero');
  if (hero) {
    hero.addEventListener('focusin',  () => clearInterval(timer));
    hero.addEventListener('focusout', startAuto);
    hero.addEventListener('mouseenter', () => clearInterval(timer));
    hero.addEventListener('mouseleave', startAuto);
  }
})();


// ── Scroll-dependent states ───────────────────────────────────
(function initScrollHandlers() {
  const header   = $('header') || qs('.header');
  const backTop  = $('backToTop');

  let ticking = false;

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      header?.classList.toggle('scrolled', y > 10);
      backTop?.classList.toggle('visible', y > 400);
      ticking = false;
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll(); // run once on load
})();


// ── Mobile Nav Drawer ────────────────────────────────────────
(function initMobileNav() {
  const hamburger  = $('hamburger');
  const overlay    = $('navOverlay');
  const drawer     = $('navDrawer');
  const closeBtn   = $('drawerClose');
  const drawerLinks = qsa('a', drawer);

  if (!hamburger || !overlay || !drawer) return;

  function openNav() {
    hamburger.classList.add('open');
    hamburger.setAttribute('aria-expanded', 'true');
    overlay.classList.add('open');
    drawer.classList.add('open');
    document.body.style.overflow = 'hidden';
    // Focus first link
    drawerLinks[0]?.focus();
  }

  function closeNav() {
    hamburger.classList.remove('open');
    hamburger.setAttribute('aria-expanded', 'false');
    overlay.classList.remove('open');
    drawer.classList.remove('open');
    document.body.style.overflow = '';
    hamburger.focus();
  }

  hamburger.addEventListener('click', () => {
    hamburger.classList.contains('open') ? closeNav() : openNav();
  });
  overlay.addEventListener('click', closeNav);
  closeBtn?.addEventListener('click', closeNav);
  drawerLinks.forEach(a => a.addEventListener('click', closeNav));

  // Trap focus inside drawer
  drawer.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const focusable = qsa('a, button', drawer).filter(el => !el.disabled);
    if (!focusable.length) return;
    const first = focusable[0];
    const last  = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault(); last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault(); first.focus();
    }
  });

  // Close on Escape
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && drawer.classList.contains('open')) closeNav();
  });
})();


// ── Emergency Banner close ────────────────────────────────────
(function initBanner() {
  const banner = $('emergencyBanner');
  const close  = $('bannerClose');
  if (!banner || !close) return;
  close.addEventListener('click', () => {
    banner.style.display = 'none';
    // Adjust sticky offsets
    document.documentElement.style.setProperty('--banner-h', '0px');
  });
})();


// ── Smooth scroll (offset-aware) ─────────────────────────────
(function initSmoothScroll() {
  document.addEventListener('click', e => {
    const anchor = e.target.closest('a[href^="#"]');
    if (!anchor) return;
    const id = anchor.getAttribute('href').slice(1);
    if (!id) return;
    const target = document.getElementById(id);
    if (!target) return;
    e.preventDefault();

    const headerH = parseFloat(getComputedStyle(document.documentElement)
      .getPropertyValue('--header-h')) || 68;
    const bannerH = qs('.emergency-banner')?.offsetHeight || 0;
    const qlH     = qs('.quick-links-bar')?.offsetHeight  || 0;
    const offset  = headerH + bannerH + qlH + 8;

    window.scrollTo({
      top: target.getBoundingClientRect().top + window.scrollY - offset,
      behavior: 'smooth'
    });
  });
})();


// ── Active nav highlight on scroll ───────────────────────────
(function initActiveNav() {
  const sections  = qsa('section[id]');
  const navLinks  = qsa('.nav a[href^="#"], .nav-drawer a[href^="#"]');
  if (!sections.length || !navLinks.length) return;

  const linkMap = {};
  navLinks.forEach(a => {
    const id = a.getAttribute('href').slice(1);
    if (!linkMap[id]) linkMap[id] = [];
    linkMap[id].push(a);
  });

  function setActive(id) {
    navLinks.forEach(a => a.classList.remove('active'));
    (linkMap[id] || []).forEach(a => a.classList.add('active'));
  }

  const obs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) setActive(entry.target.id);
    });
  }, {
    rootMargin: '-80px 0px -55% 0px',
    threshold: 0
  });

  sections.forEach(s => obs.observe(s));
})();


// ── Scroll reveal animations ─────────────────────────────────
(function initReveal() {
  if (!('IntersectionObserver' in window)) {
    // Fallback: show all immediately
    qsa('.reveal').forEach(el => el.classList.add('visible'));
    return;
  }

  const cards = qsa(
    '.specialty-card, .doctor-card, .service-item, .scheme-card, ' +
    '.contact-card, .value-item, .about-logo-large'
  );

  cards.forEach((el, i) => {
    el.classList.add('reveal', `reveal-d${(i % 5) + 1}`);
  });

  const obs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

  cards.forEach(el => obs.observe(el));
})();


// ── Appointment Form ─────────────────────────────────────────
(function initForm() {
  const form    = $('appointmentForm');
  const success = $('formSuccess');
  if (!form) return;

  // Set min date to today, max 90 days ahead
  const dateInput = $('appointmentDate');
  if (dateInput) {
    const today = new Date();
    const max   = new Date(today);
    max.setDate(max.getDate() + 90);
    dateInput.min = today.toISOString().split('T')[0];
    dateInput.max = max.toISOString().split('T')[0];
  }

  // Validation helpers
  function isValidPhone(val) {
    // Allow Indian formats: 10 digits, optionally +91 prefix
    return /^(\+91[-\s]?)?[6-9]\d{9}$/.test(val.replace(/[\s\-()]/g, ''));
  }

  function showError(input, msg) {
    let err = input.parentElement.querySelector('.field-error');
    if (!err) {
      err = document.createElement('span');
      err.className = 'field-error';
      err.setAttribute('role', 'alert');
      err.style.cssText = 'color:#c62828;font-size:.73rem;margin-top:.25rem;display:block;';
      input.parentElement.appendChild(err);
    }
    err.textContent = msg;
    input.style.borderColor = '#c62828';
    input.setAttribute('aria-invalid', 'true');
  }

  function clearError(input) {
    const err = input.parentElement.querySelector('.field-error');
    if (err) err.remove();
    input.style.borderColor = '';
    input.removeAttribute('aria-invalid');
  }

  // Live validation
  ['patientName', 'patientPhone', 'department'].forEach(id => {
    const el = $(id);
    if (el) el.addEventListener('blur', () => validateField(el));
  });

  function validateField(input) {
    clearError(input);
    if (input.id === 'patientName' && !input.value.trim()) {
      showError(input, 'Please enter your full name'); return false;
    }
    if (input.id === 'patientPhone') {
      if (!input.value.trim()) { showError(input, 'Please enter your phone number'); return false; }
      if (!isValidPhone(input.value)) { showError(input, 'Enter a valid 10-digit mobile number'); return false; }
    }
    if (input.id === 'department' && !input.value) {
      showError(input, 'Please select a department'); return false;
    }
    return true;
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    const nameOk  = validateField($('patientName'));
    const phoneOk = validateField($('patientPhone'));
    const deptOk  = validateField($('department'));
    if (!nameOk || !phoneOk || !deptOk) return;

    // Show success
    form.style.display    = 'none';
    if (success) success.style.display = 'flex';
  });
})();


// ── Back to top ──────────────────────────────────────────────
(function initBackToTop() {
  const btn = $('backToTop');
  if (!btn) return;
  btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  btn.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); btn.click(); }
  });
})();


/* ============================================================
   ADVANCED FEATURES
   ============================================================ */

// ── Scroll Progress Bar ──────────────────────────────────────
(function initScrollProgress() {
  const bar = $('scrollProgress');
  if (!bar) return;
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const scrollTop  = window.scrollY;
      const docHeight  = document.documentElement.scrollHeight - window.innerHeight;
      const pct        = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
      bar.style.width  = pct.toFixed(1) + '%';
      ticking = false;
    });
  }, { passive: true });
})();


// ── Animated Counter ─────────────────────────────────────────
(function initCounters() {
  if (!('IntersectionObserver' in window)) return;

  const counters = qsa('.counter[data-target]');
  if (!counters.length) return;

  // Easing: ease-out cubic
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }

  function animateCounter(el) {
    const target   = parseInt(el.dataset.target, 10);
    const duration = 1800; // ms
    const start    = performance.now();

    function step(now) {
      const elapsed  = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const value    = Math.round(easeOut(progress) * target);
      el.textContent = value.toLocaleString();
      if (progress < 1) requestAnimationFrame(step);
      else el.textContent = target.toLocaleString();
    }
    requestAnimationFrame(step);
  }

  const obs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateCounter(entry.target);
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });

  counters.forEach(c => obs.observe(c));
})();


// ── Directional Scroll Reveal ─────────────────────────────────
(function initDirectionalReveal() {
  if (!('IntersectionObserver' in window)) {
    qsa('.reveal-left, .reveal-right, .reveal-scale').forEach(el => {
      el.style.opacity = 1;
      el.style.transform = 'none';
    });
    return;
  }

  // Why cards: alternating left/right
  qsa('.why-card').forEach((el, i) => {
    el.classList.add(i % 2 === 0 ? 'reveal-left' : 'reveal-right');
  });

  // Testimonial cards: scale in
  qsa('.testimonial-card').forEach(el => el.classList.add('reveal-scale'));

  // Stat cards: scale in with stagger
  qsa('.stat-card').forEach((el, i) => {
    el.classList.add('reveal-scale');
    el.style.transitionDelay = (i * 0.08) + 's';
  });

  const obs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });

  qsa('.reveal-left, .reveal-right, .reveal-scale').forEach(el => obs.observe(el));
})();


// ── Typewriter effect for hero subtitle ──────────────────────
(function initTypewriter() {
  // Only runs on first slide, on wider screens
  if (window.innerWidth < 768) return;

  const heroP = qs('.hero-slide.active p');
  if (!heroP) return;

  const original = heroP.textContent;
  heroP.textContent = '';
  heroP.style.minHeight = '4rem';

  let i = 0;
  const speed = 22; // ms per char

  function type() {
    if (i < original.length) {
      heroP.textContent += original[i++];
      setTimeout(type, speed);
    }
  }

  // Delay until after slide fade-in
  setTimeout(type, 800);
})();


// ── Parallax depth on hero (subtle) ──────────────────────────
(function initHeroParallax() {
  const hero = qs('.hero');
  if (!hero || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    if (y > hero.offsetHeight) return;
    const activeSlide = qs('.hero-slide.active');
    if (activeSlide) {
      activeSlide.style.backgroundPositionY = (y * 0.25) + 'px';
    }
  }, { passive: true });
})();
