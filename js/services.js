// ===========================================================
// Pryme Socials — Services page-specific behavior
// Sticky jump nav highlights the category currently in view.
// ===========================================================

document.addEventListener('DOMContentLoaded', () => {
  initJumpNavScrollSpy();
});

function initJumpNavScrollSpy() {
  const links = document.querySelectorAll('.jumpnav-link');
  const sections = document.querySelectorAll('.category-section');
  if (!links.length || !sections.length) return;

  const linkMap = new Map();
  links.forEach((link) => {
    const id = link.getAttribute('href')?.replace('#', '');
    if (id) linkMap.set(id, link);
  });

  if (!('IntersectionObserver' in window)) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          links.forEach((l) => l.classList.remove('is-active'));
          const activeLink = linkMap.get(entry.target.id);
          if (activeLink) activeLink.classList.add('is-active');
        }
      });
    },
    { threshold: 0, rootMargin: '-100px 0px -65% 0px' }
  );

  sections.forEach((s) => observer.observe(s));
}
