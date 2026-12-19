/* Native fixed backgrounds on desktop, clipped viewport layers on touch devices. */
(() => {
  'use strict';
  const sections = [...document.querySelectorAll('#mobile-shooting.cinematic-section, #personal-portfolio.cinematic-section')]
    .map(section => ({ section, backdrop: section.querySelector('.cinematic-backdrop') }));
  if (!sections.length) return;

  const root = document.documentElement;
  const touch = matchMedia('(hover: none), (pointer: coarse)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const active = new Set();
  const nativeFixed = CSS.supports('background-attachment', 'fixed');
  const canClip = CSS.supports('clip-path', 'inset(0)') || CSS.supports('-webkit-clip-path', 'inset(0)');
  let fallback = false;
  let frame = 0;

  function updateClipping() {
    frame = 0;
    if (!fallback || document.hidden) return;
    const viewportHeight = window.visualViewport?.height || innerHeight;
    const measurements = sections.map(({ section, backdrop }) => ({
      backdrop,
      section: section.getBoundingClientRect(),
      height: backdrop.getBoundingClientRect().height
    }));
    for (const { backdrop, section, height } of measurements) {
      const top = Math.max(0, section.top);
      const bottom = Math.min(viewportHeight, section.bottom);
      const visible = bottom > top;
      backdrop.style.setProperty('--cinematic-clip-top', visible ? top.toFixed(2) + 'px' : '100%');
      backdrop.style.setProperty('--cinematic-clip-bottom', visible ? Math.max(0, height - bottom).toFixed(2) + 'px' : '0px');
      backdrop.classList.toggle('is-visible', visible);
    }
  }

  function schedule() {
    if (fallback && active.size && !document.hidden && !frame) frame = requestAnimationFrame(updateClipping);
  }

  function configure() {
    fallback = canClip && (touch.matches || !nativeFixed) && !reduced.matches && !root.hasAttribute('data-still');
    cancelAnimationFrame(frame);
    frame = 0;
    for (const { backdrop } of sections) {
      backdrop.classList.toggle('is-viewport-fixed', fallback);
      if (!fallback) {
        backdrop.classList.remove('is-visible');
        backdrop.style.removeProperty('--cinematic-clip-top');
        backdrop.style.removeProperty('--cinematic-clip-bottom');
      }
    }
    updateClipping();
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) active.add(entry.target);
        else active.delete(entry.target);
      }
      // Also clear the last visible clip when both sections leave the viewport.
      cancelAnimationFrame(frame);
      updateClipping();
    }, { rootMargin: '160px 0px' });
    sections.forEach(({ section }) => observer.observe(section));
  } else sections.forEach(({ section }) => active.add(section));

  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', configure, { passive: true });
  window.visualViewport?.addEventListener('resize', schedule, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else configure();
  });
  touch.addEventListener('change', configure);
  reduced.addEventListener('change', configure);
  new MutationObserver(configure).observe(root, { attributes: true, attributeFilter: ['data-still'] });
  configure();
})();
