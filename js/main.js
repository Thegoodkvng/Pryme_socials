// ===========================================================
// Pryme Socials — Shared site behavior
// ===========================================================

document.addEventListener('DOMContentLoaded', () => {
  initHeader();
  initMobileMenu();
  initScrollReveal();
  initSmoothAnchors();
});

/* ---------- Header: scroll state ---------- */
function initHeader() {
  const header = document.querySelector('.site-header');
  if (!header) return;
  const logoImg = header.querySelector('.logo-mark');
  const logoDefault = logoImg?.dataset.logoDefault || logoImg?.src;
  const logoScrolled = logoImg?.dataset.logoScrolled;
  const fadeDuration = 50; // ms

  const fadeSwap = (img, newSrc) => {
    if (!img) return;
    if (img.dataset.isFading === 'true') return;
    img.dataset.isFading = 'true';
    img.style.transition = `opacity ${fadeDuration}ms ease-out`;
    img.style.opacity = 0;
    setTimeout(() => {
      img.src = newSrc;
      const finish = () => {
        img.style.opacity = 1;
        setTimeout(() => { img.dataset.isFading = 'false'; }, fadeDuration);
      };
      if (img.complete) {
        finish();
      } else {
        img.onload = finish;
      }
    }, fadeDuration);
  };

  let lastIsScrolled = null;

  const onScroll = () => {
    const hero = document.querySelector('.hero');
    const headerH = header.offsetHeight || 0;
    const heroBottom = hero ? (hero.offsetTop + hero.offsetHeight) : 40;
    const isScrolled = (window.scrollY + headerH) >= heroBottom;

    // Only act when the scrolled state actually changes
    if (isScrolled === lastIsScrolled) return;
    lastIsScrolled = isScrolled;

    header.classList.toggle('is-scrolled', isScrolled);

    if (logoImg && logoScrolled) {
      const targetSrc = isScrolled ? logoScrolled : logoDefault;
      // Prevent unnecessary swaps if already using correct src
      if (!logoImg.src || logoImg.src.indexOf(targetSrc) === -1) {
        fadeSwap(logoImg, targetSrc);
      }
    }
  };

  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
}

/* ---------- Mobile menu toggle ---------- */
function initMobileMenu() {
  const toggle = document.querySelector('.mobile-toggle');
  const menu = document.querySelector('.mobile-menu');
  if (!toggle || !menu) return;

  toggle.addEventListener('click', () => {
    const isOpen = menu.classList.toggle('is-open');
    toggle.classList.toggle('is-open', isOpen);
    toggle.setAttribute('aria-expanded', String(isOpen));
    document.body.style.overflow = isOpen ? 'hidden' : '';
  });

  menu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      menu.classList.remove('is-open');
      toggle.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    });
  });
}

/* ---------- Scroll-triggered reveal animations ---------- */
function initScrollReveal() {
  const targets = document.querySelectorAll('.reveal, .reveal-stagger');
  if (!targets.length) return;

  if (!('IntersectionObserver' in window)) {
    targets.forEach((t) => t.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15, rootMargin: '0px 0px -60px 0px' }
  );

  targets.forEach((t) => observer.observe(t));
}

/* ---------- Smooth scroll for in-page anchors (with header offset) ---------- */
function initSmoothAnchors() {
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const id = link.getAttribute('href');
      if (!id || id === '#') return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      const headerH = document.querySelector('.site-header')?.offsetHeight || 0;
      const top = target.getBoundingClientRect().top + window.scrollY - headerH - 16;
      window.scrollTo({ top, behavior: 'smooth' });
    });
  });
}
