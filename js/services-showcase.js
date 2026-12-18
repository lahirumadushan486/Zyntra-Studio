(() => {
  'use strict';
  const section = document.querySelector('#services-full.services-showcase');
  if (!section) return;
  const nav = section.querySelector('.expertise-tabs');
  const tabs = [...nav.querySelectorAll('[role="tab"]')];
  const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
  const position = section.querySelector('.expertise-position');
  const mobile = matchMedia('(max-width: 760px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const animations = new Set();
  const entrances = [];
  const paused = () => reduced.matches || root.hasAttribute('data-still');
  let current = 0;
  let visible = false;
  let entered = false;
  let frame = 0;
  function animate(element,frames,options) {
    const animation = element.animate(frames,{easing:'cubic-bezier(.22,1,.36,1)',...options});
    animations.add(animation);
    animation.finished.then(()=>animations.delete(animation),()=>animations.delete(animation));
    return animation;
  }
  function cancelSelectionMotion() {
    animations.forEach(animation => animation.cancel());
    animations.clear();
    section.querySelectorAll('.expertise-outgoing').forEach(element => element.remove());
  }
  function alignActive(scroll,smooth=true) {
    nav.setAttribute('aria-orientation',mobile.matches ? 'horizontal' : 'vertical');
    nav.style.setProperty('--expertise-active-top',tabs[current].offsetTop+'px');
    nav.style.setProperty('--expertise-active-height',tabs[current].offsetHeight+'px');
    if (scroll && mobile.matches) {
      nav.scrollTo({left:tabs[current].offsetLeft-(nav.clientWidth-tabs[current].clientWidth)/2,behavior:paused() || !smooth?'instant':'smooth'});
    }
  }
  function select(index,animateChange=true) {
    const next = (index + panels.length) % panels.length;
    if (next === current) { alignActive(true); return; }
    const outgoing = panels[current].querySelector('.expertise-visual').cloneNode(true);
    cancelSelectionMotion();
    current = next;
    tabs.forEach((tab,i) => {
      tab.setAttribute('aria-selected',String(i===current));
      tab.tabIndex = i===current ? 0 : -1;
      panels[i].hidden = i!==current;
    });
    position.textContent = String(current+1).padStart(2,'0')+' / '+panels.length;
    alignActive(true);
    scheduleParallax();
    if (!animateChange || paused() || document.hidden || !visible || !Element.prototype.animate) return;
    const panel = panels[current];
    const media = panel.querySelector('.expertise-media');
    const overlay = document.createElement('div');
    overlay.className = 'expertise-outgoing';
    overlay.setAttribute('aria-hidden','true');
    overlay.inert = true;
    overlay.append(outgoing);
    media.append(overlay);
    const exit = animate(overlay,[{opacity:1,translate:'none'},{opacity:0,translate:'-10px 0'}],{duration:220});
    exit.finished.then(()=>overlay.remove(),()=>overlay.remove());
    const visual = panel.querySelector('.expertise-visual');
    animate(visual,[{clipPath:'inset(0 100% 0 0)',scale:1.06},{clipPath:'inset(0)',scale:1}],{duration:650});
    animate(panel.querySelector('.expertise-number'),[{opacity:0,translate:'0 15px'},{opacity:1,translate:'none'}],{duration:550});
    animate(panel.querySelector('h3'),[{opacity:0,clipPath:'inset(100% 0 0)',translate:'0 12px'},{opacity:1,clipPath:'inset(0)',translate:'none'}],{duration:600,delay:60});
    panel.querySelectorAll('.expertise-content p,.expertise-content ul,.expertise-content a').forEach((element,i) => {
      animate(element,[{opacity:0,translate:'0 10px'},{opacity:1,translate:'none'}],{duration:500,delay:100+i*65,fill:'backwards'});
    });
    animate(position,[{opacity:.4,translate:'0 4px'},{opacity:1,translate:'none'}],{duration:400});
  }
  tabs.forEach((tab,i) => {
    tab.addEventListener('click',() => select(i));
    tab.addEventListener('keydown',event => {
      const keys = {ArrowDown:i+1,ArrowRight:i+1,ArrowUp:i-1,ArrowLeft:i-1,Home:0,End:tabs.length-1};
      if (!(event.key in keys)) return;
      event.preventDefault();
      const next = (keys[event.key]+tabs.length)%tabs.length;
      select(next);
      tabs[next].focus({preventScroll:true});
    });
  });
  section.querySelector('[data-expertise-previous]').addEventListener('click',() => select(current-1));
  section.querySelector('[data-expertise-next]').addEventListener('click',() => select(current+1));
  function hashId(hash) {
    try { return decodeURIComponent(hash.replace(/^#/,'')); }
    catch { return ''; }
  }
  function fromHash(scroll=false) {
    const index = panels.findIndex(panel => panel.id===hashId(location.hash));
    if (index<0) return;
    select(index,false);
    if (scroll) panels[index].scrollIntoView({behavior:paused()?'instant':'smooth',block:'start'});
  }
  const normalPath = path => path==='/' ? '/index.html' : path;
  document.addEventListener('click',event => {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const url = new URL(link.href,location.href);
    if (url.origin!==location.origin || normalPath(url.pathname)!==normalPath(location.pathname)) return;
    const id = hashId(url.hash);
    let index = panels.findIndex(panel => panel.id===id);
    if (id==='services-full') {
      const name = link.closest('.service-stack__card')?.querySelector('h3')?.textContent.trim() || link.textContent.trim();
      index = panels.findIndex(panel => panel.querySelector('h3').textContent.trim()===name);
    }
    if (index>=0) select(index,false);
  },true);
  addEventListener('hashchange',() => fromHash(true));
  addEventListener('popstate',() => fromHash(true));
  function paintParallax() {
    frame = 0;
    if (paused() || !visible || document.hidden) { section.style.removeProperty('--expertise-parallax'); return; }
    const rect = panels[current].querySelector('.expertise-media').getBoundingClientRect();
    const offset = Math.max(-3,Math.min(3,(innerHeight/2-rect.top-rect.height/2)*.015));
    section.style.setProperty('--expertise-parallax',offset.toFixed(2)+'px');
  }
  function scheduleParallax() { if (!frame && visible && !paused() && !document.hidden) frame=requestAnimationFrame(paintParallax); }
  function sync() {
    section.classList.toggle('expertise-running',visible && !document.hidden && !paused());
    if (paused() || document.hidden || !visible) {
      cancelSelectionMotion();
      section.style.removeProperty('--expertise-parallax');
    }
    entrances.forEach(animation => {
      if (animation.playState==='finished') return;
      if (paused()) animation.finish();
      else if (visible && !document.hidden) animation.play();
      else animation.pause();
    });
    scheduleParallax();
  }
  function enter() {
    if (entered) return;
    entered=true;
    if (paused() || !section.animate) return;
    section.querySelectorAll('[data-expertise-entrance],.expertise-tab').forEach((element,i) => {
      entrances.push(element.animate([{opacity:0,translate:'0 12px'},{opacity:1,translate:'none'}],{duration:650,delay:Math.min(i*45,450),easing:'ease-out',fill:'backwards'}));
    });
    entrances.push(section.querySelector('.expertise-header').animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}],{duration:750,easing:'ease-out'}));
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      visible=entries[0].isIntersecting;
      if (visible) enter();
      sync();
    },{threshold:.08}).observe(section);
  } else { visible=true; sync(); }
  if ('ResizeObserver' in window) new ResizeObserver(()=>alignActive(mobile.matches,false)).observe(nav);
  mobile.addEventListener('change',()=>alignActive(true,false));
  document.fonts?.ready.then(()=>alignActive(mobile.matches,false));
  addEventListener('scroll',scheduleParallax,{passive:true});
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',sync);
  new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['data-still']});
  alignActive(false);
  fromHash();
})();
