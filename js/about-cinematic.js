(() => {
  'use strict';
  const section = document.querySelector('#about.about-cinematic');
  if (!section) return;
  const details = section.querySelector('.about-disclosure');
  const toggle = details.querySelector('summary');
  const label = toggle.querySelector('.about-discover__label');
  const panel = section.querySelector('#about-details');
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const paused = () => reduced.matches || root.hasAttribute('data-still');
  let visible = false;
  let entered = false;
  let desiredOpen = false;
  let fold;
  let contentAnimations = [];
  const entrances = [];
  details.open = false;
  panel.inert = true;
  toggle.id = 'about-discover-toggle';
  panel.setAttribute('role','region');
  panel.setAttribute('aria-labelledby',toggle.id);
  function reflect() {
    toggle.setAttribute('aria-expanded',String(desiredOpen));
    label.textContent = desiredOpen ? 'CLOSE ABOUT' : 'DISCOVER ZYNTRA STUDIO';
    panel.inert = !desiredOpen;
  }
  function settle() {
    fold?.cancel();
    fold = null;
    details.open = desiredOpen;
    reflect();
  }
  function revealContent() {
    contentAnimations.forEach(animation => animation.cancel());
    contentAnimations = [];
    if (paused() || !panel.animate) return;
    panel.querySelectorAll('p,h3,li,a').forEach((element,index) => {
      contentAnimations.push(element.animate([{opacity:0,translate:'0 8px'},{opacity:1,translate:'none'}],{duration:420,delay:Math.min(index*35,300),easing:'ease-out',fill:'backwards'}));
    });
  }
  function change(open) {
    const currentHeight = details.open ? panel.getBoundingClientRect().height : 0;
    const opacity = details.open ? +getComputedStyle(panel).opacity : 0;
    desiredOpen = open;
    fold?.cancel();
    reflect();
    if (paused() || document.hidden || !visible || !panel.animate) { settle(); return; }
    details.open = true;
    if (open) revealContent();
    else { contentAnimations.forEach(animation => animation.cancel()); contentAnimations = []; }
    const animation = panel.animate([{height:currentHeight+'px',opacity},{height:(open ? panel.scrollHeight : 0)+'px',opacity:open ? 1 : 0}],{duration:440,easing:'cubic-bezier(.22,1,.36,1)',fill:'both'});
    fold = animation;
    animation.onfinish = () => { if (fold === animation) settle(); };
  }
  toggle.addEventListener('click',event => { event.preventDefault(); change(!desiredOpen); });
  details.addEventListener('toggle',() => {
    if (!fold && details.open !== desiredOpen) { desiredOpen = details.open; reflect(); }
  });
  function sync() {
    const running = visible && !document.hidden && !paused();
    section.classList.toggle('about-motion-running',running);
    if ((!running || paused()) && fold) settle();
    for (const animation of [...entrances,...contentAnimations]) {
      if (animation.playState === 'finished' || animation.playState === 'idle') continue;
      if (paused()) animation.finish();
      else if (running) animation.play();
      else animation.pause();
    }
  }
  function enter() {
    if (entered) return;
    entered = true;
    if (paused() || !section.animate) return;
    section.querySelectorAll('[data-about-entrance]').forEach((element,index) => {
      const left = element.classList.contains('about-image-reveal--left');
      const right = element.classList.contains('about-image-reveal--right');
      const start = left ? '-25px 0' : right ? '25px 0' : '0 20px';
      entrances.push(element.animate([{opacity:0,translate:start},{opacity:1,translate:'none'}],{duration:800,delay:Math.min(index*75,450),easing:'cubic-bezier(.22,1,.36,1)',fill:'backwards'}));
    });
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      if (visible) enter();
      sync();
    },{threshold:.08}).observe(section);
  } else { visible = true; sync(); }
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',sync);
  new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['data-still']});
})();
