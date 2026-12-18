(() => {
  'use strict';

  const scope = document.querySelector('.custom-builder-promo, .builder-page');
  if (!scope) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const enabled = () => !reduced.matches && !root.hasAttribute('data-still') && !document.hidden;
  const running = new Set();
  const folds = new Map();
  const ease = 'cubic-bezier(.22, 1, .36, 1)';

  function play(element, frames, options) {
    if (!enabled() || !element.animate) return;
    const animation = element.animate(frames, {easing: ease, fill: 'backwards', ...options});
    running.add(animation);
    const remove = () => running.delete(animation);
    animation.finished.then(remove, remove);
    return animation;
  }

  if ('IntersectionObserver' in window) {
    const lines = [...scope.querySelectorAll('[data-builder-line]')];
    const entries = [...scope.querySelectorAll('[data-builder-enter]')];
    const observer = new IntersectionObserver(items => {
      items.forEach(({target,isIntersecting}) => {
        if (!isIntersecting) return;
        observer.unobserve(target);
        const lineIndex = lines.indexOf(target);
        if (lineIndex >= 0) {
          play(target,[{translate:'0 64px'},{translate:'none'}],{duration:730,delay:lineIndex*100});
        } else {
          const index = entries.indexOf(target);
          play(target,[{opacity:.08,translate:'0 20px',scale:.96},{opacity:1,translate:'none',scale:1}],
            {duration:600,delay:Math.min(index,5)*65});
        }
      });
    }, {threshold:.12});
    [...lines,...entries].forEach(item => observer.observe(item));
  }

  function settle(group, open) {
    const body = group.querySelector('.builder-group__body');
    folds.get(group)?.animation.cancel();
    folds.delete(group);
    group.toggleAttribute('open', open);
    group.removeAttribute('data-closing');
    body.style.removeProperty('overflow');
    body.inert = false;
  }

  function toggleGroup(group, open, smooth) {
    const body = group.querySelector('.builder-group__body');
    const current = group.open ? body.getBoundingClientRect().height : 0;
    if (folds.has(group)) settle(group,true);
    if (!smooth || !enabled() || !body.animate) {
      settle(group,open);
      return;
    }
    group.open = true;
    group.toggleAttribute('data-closing',!open);
    body.inert = !open;
    const target = open ? body.getBoundingClientRect().height : 0;
    body.style.overflow = 'clip';
    const animation = play(body,[{height:current+'px',opacity:current ? 1 : .22},{height:target+'px',opacity:open ? 1 : .15}],
      {duration:280,fill:'both'});
    folds.set(group,{animation,open});
    animation.finished.then(() => {
      if (folds.get(group)?.animation === animation) settle(group,open);
    }, () => {});
  }

  function syncMotion() {
    if (enabled()) return;
    folds.forEach(({open},group) => settle(group,open));
    running.forEach(animation => animation.cancel());
  }
  reduced.addEventListener('change',syncMotion);
  new MutationObserver(syncMotion).observe(root,{attributes:true,attributeFilter:['data-still']});
  document.addEventListener('visibilitychange',syncMotion);

  const form = scope.querySelector('#custom-package-form');
  if (!form) return;

  const groups = [...form.querySelectorAll('.builder-group')];
  const validation = form.querySelector('#custom-package-validation');
  const total = form.querySelector('#custom-package-total');
  const result = scope.querySelector('#custom-package-result');
  const coupon = form.querySelector('#custom-coupon-status');
  let previousValidation = validation.textContent;

  groups.forEach(group => {
    group.querySelector('summary').addEventListener('click',event => {
      event.preventDefault();
      toggleGroup(group,!group.open || group.hasAttribute('data-closing'),true);
    });
  });

  function hasSelection(group) {
    if (group.querySelector('#custom-coupon-code')) return !form.querySelector('#custom-coupon-remove').hidden;
    return [...group.querySelectorAll('input:not([type="radio"])')].some(input => {
      if (input.closest('[hidden]')) return false;
      return input.type === 'checkbox' ? input.checked : input.type === 'number' && input.valueAsNumber > 0;
    });
  }

  function refreshSelections(openSelected = false) {
    groups.forEach(group => {
      const selected = hasSelection(group);
      group.querySelector('.builder-group__selected').hidden = !selected;
      if (openSelected && selected && !group.open) toggleGroup(group,true,false);
    });
  }

  function revealInvalid(trigger) {
    const message = validation.textContent;
    let field = [...form.querySelectorAll('[aria-invalid="true"]')].find(item => !item.closest('[hidden]') && item.closest('.builder-group:not([open])'));
    if (!field && /duration.*YouTube/i.test(message)) field = form.querySelector('#custom-youtube-durations input[aria-invalid="true"]');
    if (!field && /Select an editing type/i.test(message)) field = form.querySelector('input[name="custom-youtube-editing-type"]');
    if (!field && /at least one platform/i.test(message)) field = form.querySelector('#custom-platforms input');
    if (!field && /coupon requires/i.test(message)) field = form.querySelector('#custom-coupon-code');
    const group = field?.closest('.builder-group');
    if (!group || (group.open && !group.hasAttribute('data-closing'))) return;
    toggleGroup(group,true,false);
    if (trigger) field.focus();
  }

  for (const type of ['input','change','click']) form.addEventListener(type,() => queueMicrotask(refreshSelections));
  form.addEventListener('invalid',event => {
    const group = event.target.closest('.builder-group:not([open])');
    if (group) {
      toggleGroup(group,true,false);
      requestAnimationFrame(() => event.target.focus());
    }
  },true);
  form.addEventListener('submit',() => queueMicrotask(() => revealInvalid(true)));
  new MutationObserver(() => {
    if (validation.textContent === previousValidation) return;
    previousValidation = validation.textContent;
    if (validation.classList.contains('is-error')) revealInvalid(true);
  }).observe(validation,{childList:true,subtree:true});
  new MutationObserver(() => refreshSelections()).observe(coupon,{childList:true,subtree:true});

  const shapes = [
    'M3 18 17 4l3 3L6 21H3Zm12-12 3 3',
    'M3 6h13v13H3Zm13 5 5-3v10l-5-3',
    'M3 6h13v13H3Zm13 5 5-3v10l-5-3M7 9h4m-4 6h4',
    'M8 2h8v20H8Zm3 17h2',
    'M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5Z',
    'M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5ZM4 4l2 2m12 12 2 2'
  ];
  form.querySelectorAll('.custom-package-builder__service, .custom-package-builder__ai-video-option').forEach((service,index) => {
    if (!shapes[index]) return;
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    const outline = document.createElementNS(svg.namespaceURI,'path');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('aria-hidden','true');
    svg.classList.add('builder-service-icon');
    outline.setAttribute('d',shapes[index]);
    svg.append(outline);
    service.prepend(svg);
  });

  let previousTotal = total.textContent;
  let totalAnimation;
  new MutationObserver(() => {
    if (total.textContent === previousTotal) return;
    previousTotal = total.textContent;
    totalAnimation?.cancel();
    totalAnimation = play(total,[{opacity:.6,translate:'0 4px'},{opacity:1,translate:'none'}],{duration:220});
  }).observe(total,{childList:true,subtree:true});
  new MutationObserver(() => {
    if (!result.hidden) play(result,[{opacity:.25,translate:'0 12px'},{opacity:1,translate:'none'}],{duration:440});
  }).observe(result,{attributes:true,attributeFilter:['hidden']});
  document.addEventListener('DOMContentLoaded', () => refreshSelections(true), {once:true});
})();

