(() => {
  'use strict';

  const section = document.getElementById('our-work');
  if (!section) return;
  const filters = [...section.querySelectorAll('[data-filter]')];
  const projects = [...section.querySelectorAll('.work-project')];
  const images = new Set();
  const animations = new Set();
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = matchMedia('(min-width: 821px) and (hover: hover) and (pointer: fine)');
  const root = document.documentElement;
  const paused = () => motion.matches || root.hasAttribute('data-still');
  const easing = 'cubic-bezier(.22, 1, .36, 1)';
  let frame = 0;

  function animate(element, keyframes, options) {
    if (paused() || typeof element.animate !== 'function') return;
    const animation = element.animate(keyframes, {easing, fill: 'backwards', ...options});
    animations.add(animation);
    const forget = () => animations.delete(animation);
    animation.finished.then(forget, forget);
  }

  function cancelAnimations() {
    animations.forEach(animation => animation.cancel());
    animations.clear();
  }

  function paint() {
    frame = 0;
    images.forEach(project => {
      const image = project.querySelector('img');
      if (paused() || !desktop.matches || project.hidden) {
        image.style.removeProperty('--work-image-y');
        return;
      }
      const {top,height} = project.querySelector('.work-project__media').getBoundingClientRect();
      const position = (innerHeight / 2 - top - height / 2) / innerHeight;
      image.style.setProperty('--work-image-y', Math.max(-7, Math.min(7, position * 12)) + 'px');
    });
  }

  function schedulePaint() {
    if (images.size && !frame) frame = requestAnimationFrame(paint);
  }

  function applyFilter(button) {
    if (button.getAttribute('aria-pressed') === 'true') return;
    cancelAnimations();
    const previous = new Map(projects.filter(project => !project.hidden).map(project => [project, project.getBoundingClientRect().top]));
    filters.forEach(item => item.setAttribute('aria-pressed', String(item === button)));

    projects.forEach(project => {
      project.hidden = button.dataset.filter !== 'all' && project.dataset.category !== button.dataset.filter;
    });
    projects.filter(project => !project.hidden).forEach(project => {
      if (!previous.has(project)) {
        animate(project, [{opacity: .45, translate: '0 12px'}, {opacity: 1, translate: 'none'}], {duration: 280});
        return;
      }
      const distance = previous.get(project) - project.getBoundingClientRect().top;
      // Animate small layout adjustments without sending large rows across the viewport.
      const shift = Math.max(-32, Math.min(32, distance));
      if (shift) animate(project, [{opacity: .75, translate: '0 ' + shift + 'px'}, {opacity: 1, translate: 'none'}], {duration: 260});
    });
    schedulePaint();
  }

  filters.forEach(button => button.addEventListener('click', () => applyFilter(button)));
  section.classList.add('is-work-enhanced');

  if ('IntersectionObserver' in window) {
    const headline = section.querySelector('#selected-work-title');
    const hasEntered = new WeakSet();
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        const item = entry.target;
        if (item === headline) {
          if (!entry.isIntersecting) return;
          observer.unobserve(item);
          item.querySelectorAll('.work-mask > span').forEach((line,index) => {
            animate(line, [{translate: '0 68px'}, {translate: 'none'}], {duration: 800, delay: 90 * index});
          });
          return;
        }
        if (!entry.isIntersecting) {
          images.delete(item);
          item.querySelector('img').style.removeProperty('--work-image-y');
          if (entry.boundingClientRect.height && entry.boundingClientRect.bottom < 0) hasEntered.delete(item);
          return;
        }
        images.add(item);
        if (hasEntered.has(item) || item.matches(':focus-within')) return;
        hasEntered.add(item);
        const media = item.querySelector('.work-project__media');
        const category = item.querySelector('.work-mask > span');
        const isLeft = ['graphic', 'ai', 'web'].includes(item.dataset.category);
        const from = desktop.matches && isLeft ? '-32px 0' : '0 48px';
        const wipe = getComputedStyle(item).getPropertyValue('--work-wipe').trim();
        animate(category, [{opacity: .35, translate: from}, {opacity: 1, translate: 'none'}], {duration: 740});
        animate(media, [{clipPath: wipe, opacity: .1}, {clipPath: 'inset(0 round 16px)', opacity: 1}], {duration: 870});
        animate(media.querySelector('img'), [{transform: 'scale(1.05)'}, {transform: 'none'}], {duration: 870});
      });
      schedulePaint();
    }, {threshold: .12});

    observer.observe(headline);
    projects.forEach(project => observer.observe(project));
    addEventListener('scroll', schedulePaint, {passive: true});
    addEventListener('resize', schedulePaint, {passive: true});
  }

  section.addEventListener('focusin', event => {
    const project = event.target.closest('.work-project');
    if (!project) return;
    animations.forEach(animation => {
      if (project.contains(animation.effect.target)) animation.finish();
    });
  });

  function syncMotion() {
    if (paused()) cancelAnimations();
    schedulePaint();
  }

  new MutationObserver(syncMotion).observe(root, {attributes: true, attributeFilter: ['data-still']});
  motion.addEventListener('change', syncMotion);
  desktop.addEventListener('change', schedulePaint);
})();

