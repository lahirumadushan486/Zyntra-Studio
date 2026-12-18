(() => {
  'use strict';
  const sections = [...document.querySelectorAll('#personal-portfolio.studio-portfolio,#creative-team.studio-team')];
  if (sections.length !== 2) return;
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const paused = () => reduced.matches || root.hasAttribute('data-still');
  const visible = new Set();
  const animations = new Map();
  const revealed = new WeakSet();
  const count = sections[0].querySelector('[data-studio-count]');
  let counterStarted = false;
  let counterDone = false;
  let elapsed = 0;
  let previous = 0;
  let counterFrame = 0;
  let scrollFrame = 0;
  function tick(time) {
    counterFrame = 0;
    if (!visible.has(sections[0]) || document.hidden || paused()) { previous = 0; return; }
    if (previous) elapsed += time - previous;
    previous = time;
    const progress = Math.min(1, elapsed / 1500);
    count.textContent = String(Math.min(4, Math.floor(4 * (1 - (1 - progress) ** 3))));
    if (progress < 1) counterFrame = requestAnimationFrame(tick);
    else { count.textContent = '4'; counterDone = true; }
  }
  function parallax() {
    scrollFrame = 0;
    if (paused() || document.hidden || !visible.has(sections[0])) return;
    const rect = sections[0].getBoundingClientRect();
    const offset = Math.max(-10, Math.min(10, (innerHeight / 2 - rect.top - rect.height / 2) * .025));
    sections[0].style.setProperty('--studio-parallax', offset.toFixed(2) + 'px');
  }
  function schedule() {
    if (!scrollFrame && !paused() && visible.has(sections[0])) scrollFrame = requestAnimationFrame(parallax);
  }
  function sync() {
    for (const section of sections) {
      const running = visible.has(section) && !document.hidden && !paused();
      section.classList.toggle('studio-running', running);
      for (const animation of animations.get(section) || []) {
        if (animation.playState === 'finished') continue;
        if (paused()) animation.finish();
        else if (running) animation.play();
        else animation.pause();
      }
    }
    if (paused()) {
      count.textContent = '4';
      counterDone = true;
      sections[0].style.removeProperty('--studio-parallax');
    }
    if (counterStarted && !counterDone && visible.has(sections[0]) && !document.hidden && !paused()) {
      if (!counterFrame) counterFrame = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(counterFrame);
      counterFrame = 0;
      previous = 0;
    }
    schedule();
  }
  function reveal(section) {
    if (revealed.has(section)) return;
    revealed.add(section);
    if (section === sections[0] && !counterDone) {
      counterStarted = true;
      count.textContent = paused() ? '4' : '0';
    }
    if (paused() || !Element.prototype.animate) return;
    const running = [];
    section.querySelectorAll('[data-studio-reveal]').forEach((element, index) => {
      const image = element.matches('figure,.studio-person__image');
      const frames = image
        ? [{opacity:.15,clipPath:'inset(0 0 100% 0)'},{opacity:1,clipPath:'inset(0)'}]
        : [{opacity:0,translate:'0 20px'},{opacity:1,translate:'none'}];
      const animation = element.animate(frames, {duration:image ? 950 : 700,delay:Math.min(index * 65,500),easing:'cubic-bezier(.22,1,.36,1)',fill:'backwards'});
      running.push(animation);
      if (element.matches('.studio-person__image')) {
        running.push(element.querySelector('img').animate([{scale:1.08},{scale:1}],{duration:1200,easing:'ease-out'}));
      }
    });
    if (section === sections[0]) running.push(section.querySelector('.studio-plus').animate([{opacity:0,translate:'0 10px'},{opacity:1,translate:'none'}],{duration:550,delay:650,fill:'backwards'}));
    animations.set(section,running);
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) { visible.add(entry.target); reveal(entry.target); }
        else visible.delete(entry.target);
      }
      sync();
    },{threshold:.12});
    sections.forEach(section => observer.observe(section));
  } else {
    sections.forEach(section => { visible.add(section); reveal(section); });
    sync();
  }
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule,{passive:true});
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',sync);
  new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['data-still']});
})();
