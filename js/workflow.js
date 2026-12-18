(() => {
  'use strict';
  const section = document.querySelector('#process.workflow');
  if (!section) return;
  const steps = [...section.querySelectorAll('.workflow-step')];
  const info = section.querySelector('.workflow-info');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  let timer;
  let index = 0;
  let pointer = false;
  let focused = false;
  section.classList.add('workflow-ready');
  function refresh() {
    clearInterval(timer);
    const running = visible && !document.hidden && !reduced.matches && !document.documentElement.hasAttribute('data-still');
    section.classList.toggle('workflow-running', running);
    if (!running || pointer || focused) return;
    timer = setInterval(() => {
      steps.forEach((step, position) => step.classList.toggle('is-highlight', position === index));
      index = (index + 1) % steps.length;
    }, 3000);
  }
  steps.forEach(step => {
    const details = step.querySelector('details');
    details.addEventListener('toggle', () => {
      if (!details.open) {
        if (!steps.some(item => item.querySelector('details').open)) info.replaceChildren();
        return;
      }
      steps.forEach(other => { if (other !== step) other.querySelector('details').open = false; });
      const title = document.createElement('strong');
      title.textContent = step.querySelector('summary > span:nth-last-child(2)').textContent;
      const description = details.querySelector('p').cloneNode(true);
      info.replaceChildren(title, description);
      if (!reduced.matches && !document.documentElement.hasAttribute('data-still')) {
        info.animate([{opacity:0,translate:'0 5px'},{opacity:1,translate:'none'}],{duration:240});
      }
    });
  });
  section.addEventListener('pointerenter', () => { pointer = true; refresh(); });
  section.addEventListener('pointerleave', () => { pointer = false; refresh(); });
  section.addEventListener('focusin', () => { focused = true; refresh(); });
  section.addEventListener('focusout', event => { focused = section.contains(event.relatedTarget); refresh(); });
  document.addEventListener('visibilitychange', refresh);
  reduced.addEventListener('change', refresh);
  new MutationObserver(refresh).observe(document.documentElement,{attributes:true,attributeFilter:['data-still']});
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      if (visible) section.classList.add('workflow-entered');
      refresh();
    },{threshold:.15}).observe(section);
  } else { visible = true; refresh(); }
})();
