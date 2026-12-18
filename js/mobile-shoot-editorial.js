(() => {
  'use strict';

  const section = document.querySelector('#mobile-shooting.shoot-editorial');
  if (!section || !('IntersectionObserver' in window) || !Element.prototype.animate) return;

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = matchMedia('(min-width: 901px) and (hover: hover)');
  const root = document.documentElement;
  const photo = section.querySelector('.shoot-editorial__frame');
  const image = photo.querySelector('img');
  const elements = [...section.querySelectorAll('[data-shoot-reveal]')];
  const active = new Set();
  let paintFrame = 0;
  let inView = false;
  const easing = 'cubic-bezier(.22, 1, .36, 1)';
  const paused = () => motion.matches || root.hasAttribute('data-still');

  function play(element, frames, options) {
    const animation = element.animate(frames, {...options, easing, fill: 'backwards'});
    active.add(animation);
    animation.finished.then(
      () => active.delete(animation),
      () => active.delete(animation)
    );
  }

  function reveal(element, animate) {
    observer.unobserve(element);
    element.classList.remove('shoot-editorial__waiting');
    element.classList.add('shoot-editorial__revealed');
    if (!animate || paused()) return;

    if (element === photo) {
      const options = {duration: 900};
      play(photo, [
        {opacity: 0, clipPath: 'inset(10% 0 13% 0 round 22px)'},
        {opacity: 1, clipPath: 'inset(0 0 0 0 round 22px)'}
      ], options);
      play(image, [{scale: 1.06}, {scale: 1}], options);
      return;
    }

    const style = getComputedStyle(element);
    const read = (property, fallback) => style.getPropertyValue('--shoot-' + property).trim() || fallback;
    const index = element.closest('.shoot-editorial__features') ?
      Array.prototype.indexOf.call(element.parentNode.children, element) : 0;
    const x = desktop.matches ? read('slide-x','0px') : '0px';
    const y = read('slide-y','13px');
    play(element, [
      {opacity: 0, transform: 'translate(' + x + ', ' + y + ') scale(' + read('scale', '1') + ')'},
      {opacity: 1, transform: 'none'}
    ], {duration: Number(read('duration', 500)), delay: Number(read('delay', 0)) + index * 52});
  }

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) reveal(entry.target, true);
    });
  }, {threshold: .08});

  function paintParallax() {
    paintFrame = 0;
    if (!inView || paused() || document.hidden || !desktop.matches) {
      image.style.removeProperty('--shoot-image-y');
      return;
    }
    const rect = photo.getBoundingClientRect();
    const progress = (innerHeight / 2 - rect.top - rect.height / 2) / (innerHeight * .6);
    image.style.setProperty('--shoot-image-y', Math.max(-8, Math.min(8, progress * 8)).toFixed(2) + 'px');
  }

  function scheduleParallax() {
    if (!paintFrame) paintFrame = requestAnimationFrame(paintParallax);
  }
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    section.classList.toggle('is-in-view', inView);
    if (inView) addEventListener('scroll', scheduleParallax, {passive: true});
    else removeEventListener('scroll', scheduleParallax);
    scheduleParallax();
  }).observe(photo);

  function syncMotion() {
    section.classList.toggle('shoot-motion-paused',paused() || document.hidden);
    if (paused()) {
      active.forEach(animation => animation.cancel());
      elements.forEach(element => reveal(element, false));
    } else {
      active.forEach(animation => document.hidden ? animation.pause() : animation.play());
    }
    scheduleParallax();
  }

  section.addEventListener('focusin', event => {
    const target = event.target.closest('[data-shoot-reveal]');
    if (target?.classList.contains('shoot-editorial__waiting')) reveal(target, false);
    target?.getAnimations().forEach(animation => animation.finish());
  });
  motion.addEventListener('change', syncMotion);
  document.addEventListener('visibilitychange', syncMotion);
  desktop.addEventListener('change', scheduleParallax);
  new MutationObserver(syncMotion).observe(root, {attributes: true, attributeFilter: ['data-still']});

  elements.forEach(element => {
    if (paused() || element.getBoundingClientRect().bottom < 0) reveal(element, false);
    else {
      // Start offscreen elements hidden only after a working observer is installed.
      if (element.getBoundingClientRect().top > innerHeight) element.classList.add('shoot-editorial__waiting');
      observer.observe(element);
    }
  });
  syncMotion();
})();

