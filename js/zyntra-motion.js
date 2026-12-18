/* Liquid Motion 3.0. Read visual state only. No storage or navigation interception. */
(() => {
  'use strict';
  const root = document.documentElement;
  if (!root.hasAttribute('data-liquid')) return;
  const all = selector => [...document.querySelectorAll(selector)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover:hover) and (pointer:fine)');
  const still = () => reduced.matches || root.hasAttribute('data-still') || document.hidden;

  // A destination such as a print document may decline a cross-document transition.
  for (const type of ['pageswap', 'pagereveal']) {
    addEventListener(type, event => {
      const transition = event.viewTransition;
      if (!transition) return;
      transition.ready.catch(error => {
        if (!['AbortError', 'InvalidStateError'].includes(error.name)) console.warn(error);
      });
      if (still()) transition.skipTransition();
    });
  }

  const glyphs = [
    'M3 3l14 4 4 10-4 4-10-4zM3 3l8 8m-1 2a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
    'M8 3h8v18H8zM11 6h2M3 8v8m18-8v8',
    'M3 6l17-3 1 4-18 3v11h18V10H3M8 5l3 3m3-4 3 3',
    'M3 5h18v14H3zM10 9l5 3-5 3zM6 5v14m12-14v14',
    'M11 3Q12 11 20 12Q12 13 11 21Q10 13 2 12Q10 11 11 3ZM18 3v5m-2.5-2.5h5',
    'M4 20V10m8 10V6m8 14v-6M3 6l9-4 8 7',
    'M3 4h18v16H3zM3 8h18m-12 3-3 3 3 3m6-6 3 3-3 3',
    'M3 3h15v15H3zM7 21h14V7M3 14l5-5 5 5 2-2 3 3',
    'M3 10h5l12-6v16L8 14H3zM8 14l2 7H6l-2-7',
    'M3 5h18v16H3zM3 10h18M8 3v4m8-4v4M8 15l3 3 5-5',
    'M6 8V3h12v5M6 17H2V8h20v9h-4M6 14h12v7H6z'
  ];
  for (const selector of ['.service-num', '.detail-num']) {
    all(selector).forEach((number, i) => {
      if (!glyphs[i]) return;
      const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      icon.setAttribute('aria-hidden', 'true');
      icon.setAttribute('viewBox', '0 0 24 24');
      icon.innerHTML = '<path d="' + glyphs[i] + '"/>';
      number.append(icon);
    });
  }

  const steps = all('[data-process-step]');
  let tracking = false, frame = 0;
  function progress() {
    frame = 0;
    if (!tracking || still()) return;
    const boxes = steps.map(step => step.getBoundingClientRect());
    const first = boxes[0];
    const last = boxes.at(-1);
    const span = last.bottom - first.top;
    const ratio = (innerHeight * .64 - first.top) / span;
    const active = Math.max(0, Math.min(steps.length - 1, Math.floor(ratio * steps.length)));
    steps.forEach((step, i) => step.classList.toggle('lm-current', i === active));
    steps[0].parentElement.style.setProperty('--lm-progress', Math.min(1, Math.max(0, ratio)));
  }
  function schedule() {
    if (!frame && tracking && !still()) frame = requestAnimationFrame(progress);
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const {target, isIntersecting} of entries) {
        target.classList.toggle('lm-in', isIntersecting);
        if (isIntersecting) target.classList.add('lm-seen');
        if (target === steps[0]?.parentElement) {
          tracking = isIntersecting;
          for (const type of ['scroll', 'resize']) {
            if (tracking) addEventListener(type, schedule, {passive:true});
            else removeEventListener(type, schedule);
          }
          schedule();
        }
      }
    });
    all('.process-journey__cards,.package-card,.offer-card,.shoot-copy,.personal-portfolio-card,.final-cta,.contact-info,.mobile-shoot__form,.site-footer,.about-copy,.announce,.offers-preview,.cu-stage').forEach(el => observer.observe(el));
  }

  // Only the service rows lack pointer coordinates in the existing effects.
  for (const row of all('.service-card,.detail-item')) {
    let pending = 0;
    row.addEventListener('pointermove', event => {
      if (pending || still() || !fine.matches || event.pointerType !== 'mouse') return;
      pending = requestAnimationFrame(() => {
        pending = 0;
        const rect = row.getBoundingClientRect();
        row.style.setProperty('--lm-at', (event.clientX - rect.left) + 'px ' + (event.clientY - rect.top) + 'px');
      });
    }, {passive:true});
  }
  function refresh() {
    root.classList.toggle('lm-hidden', document.hidden);
    schedule();
  }
  new MutationObserver(refresh).observe(root, {attributes:true, attributeFilter:['data-still']});
  reduced.addEventListener('change', refresh);
  document.addEventListener('visibilitychange', refresh);
  refresh();
})();
