(() => {
  'use strict';

  const stack = document.querySelector('#services .service-stack');
  if (!stack) return;

  const root = document.documentElement;
  const header = document.querySelector('.site-header');
  const rows = [...stack.querySelectorAll('.service-stack__row')];
  const surfaces = rows.map(row => row.firstElementChild);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 560px)');
  const clamp = value => Math.min(1, Math.max(0, value));
  let positions = [];
  let pinTop = 0;
  let nearby = true;
  let paintFrame = 0;
  let measureFrame = 0;

  function measure() {
    measureFrame = 0;
    stack.style.removeProperty('--stack-mobile-height');
    if (compact.matches) {
      const tallest = Math.max(...rows.map(row => row.offsetHeight));
      stack.style.setProperty('--stack-mobile-height', tallest + 'px');
    }
    const gap = parseFloat(getComputedStyle(stack).rowGap);
    let offset = 0;
    positions = rows.map(row => {
      const height = row.offsetHeight;
      const item = { offset, height };
      offset += height + gap;
      return item;
    });
    // Leave clearance for Zyntra's fixed navigation when it is taller than Arigo's 10% inset.
    pinTop = Math.ceil(Math.max(innerHeight * .10, (header?.offsetHeight || 0) + 20));
    stack.style.setProperty('--stack-top', pinTop + 'px');
    stack.classList.toggle('is-pinning', positions.every(item => item.height <= innerHeight - pinTop - 16));
    schedulePaint();
  }

  function scheduleMeasure() {
    if (!measureFrame) measureFrame = requestAnimationFrame(measure);
  }

  function schedulePaint() {
    if (!paintFrame) paintFrame = requestAnimationFrame(paint);
  }

  function motionPaused() {
    return reducedMotion.matches || root.hasAttribute('data-still');
  }

  function paint() {
    paintFrame = 0;
    if (!nearby || motionPaused() || !positions.length) return;

    const origin = stack.getBoundingClientRect().top;
    const pinning = stack.classList.contains('is-pinning');
    positions.forEach(({offset, height}, index) => {
      const top = origin + offset;
      const next = positions[index + 1];
      const depth = compact.matches ? .12 : .30;
      const scaleProgress = next && pinning ? clamp((pinTop - top) / (height * (compact.matches ? .85 : 1.55))) : 0;
      const enter = clamp((innerHeight - top) / (height * .72));
      const leave = next && pinning ? clamp((pinTop + height * .52 - origin - next.offset) / (height * .34)) : 0;
      surfaces[index].style.setProperty('--stack-scale', 1 - depth * scaleProgress);
      surfaces[index].style.setProperty('--stack-word-offset', ((1 - enter) * 105 - leave * 105) + '%');
    });
  }

  // A row may be underneath a later sticky row when a keyboard user tabs backwards.
  // Bring that row back into view only when the newly focused link is obscured.
  stack.addEventListener('focusin', event => {
    const link = event.target.closest('.service-link:focus-visible');
    if (!link || motionPaused() || !stack.classList.contains('is-pinning')) return;
    const index = rows.indexOf(link.closest('.service-stack__row'));
    if (!positions[index]) return;
    requestAnimationFrame(() => {
      const {left, top, width, height} = link.getBoundingClientRect();
      if (link.contains(document.elementFromPoint(left + width / 2, top + height / 2))) return;
      const rowTop = stack.getBoundingClientRect().top + scrollY + positions[index].offset;
      scrollTo({top: rowTop - pinTop - 2, behavior: 'instant'});
    });
  });

  addEventListener('scroll', schedulePaint, {passive: true});
  addEventListener('resize', scheduleMeasure, {passive: true});
  reducedMotion.addEventListener('change', schedulePaint);
  new MutationObserver(schedulePaint).observe(root, {attributes: true, attributeFilter: ['data-still']});
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      nearby = entry.isIntersecting;
      if (nearby) schedulePaint();
    }, {rootMargin: '35% 0px'}).observe(stack);
  }
  if (header && 'ResizeObserver' in window) new ResizeObserver(scheduleMeasure).observe(header);
  document.fonts?.ready.then(scheduleMeasure);
  measure();
})();

