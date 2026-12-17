/* Presentation only. Content, navigation, pricing and dialogs remain owned by the site. */
(() => {
  'use strict';
  const root = document.documentElement;
  const one = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = matchMedia('(min-width: 960px)');
  const mouse = matchMedia('(hover: hover) and (pointer: fine)');
  const hero = one('#home.hero');
  const still = () => reduced.matches || root.hasAttribute('data-still');
  const clamp = n => Math.min(1, Math.max(0, n));
  function decor(parent, name, markup = '') {
    const el = document.createElement('div');
    el.className = name;
    el.setAttribute('aria-hidden','true');
    el.innerHTML = markup;
    parent.append(el);
    return el;
  }
  function control(parent, label, text) {
    const el = document.createElement('button');
    el.type = 'button';
    el.setAttribute('aria-label',label);
    el.textContent = text;
    parent.append(el);
    return el;
  }
  const pause = control(one('.announce') || document.body,'Pause decorative motion','');
  pause.className = 'cu-pause';
  pause.addEventListener('click', () => {
    const stopped = root.toggleAttribute('data-still');
    pause.setAttribute('aria-label', stopped ? 'Resume decorative motion' : 'Pause decorative motion');
    window.ZyntraSnowfall?.[stopped ? 'destroy' : 'start']();
    syncMotion();
  });

  // Use the site's existing pointer and button coordinates for depth.
  if (hero) {
    const heading = hero.querySelector('h1');
    const first = heading.firstChild;
    if (first.nodeType === Node.TEXT_NODE) {
      const line = document.createElement('span');
      first.replaceWith(line);
      line.append(first);
    }
    const lines = Array.from({length:22}, (_,i) =>
      '<path opacity="'+(i===0 ? .96 : .39-i*.014)+'" stroke-width="'+(i===0?2:1)+'" d="M-40 '+(200+i*5)+' C330 '+(380-i*4)+' 465 '+(22+i*9)+' 805 '+(170+i*3)+' S1200 '+(330-i*6)+' 1490 '+(18+i*6)+'"/>').join('');
    decor(hero,'cu-wave','<svg width="100%" height="100%" viewBox="0 0 1440 340" preserveAspectRatio="none"><defs><linearGradient id="cu-ribbon"><stop stop-color="#405eff"/><stop offset=".38" stop-color="#36ceff"/><stop offset=".67" stop-color="#315bff"/><stop offset="1" stop-color="#ba6cff"/></linearGradient></defs><g fill="none" stroke="url(#cu-ribbon)">'+lines+'</g></svg>');
  }

  // Keep one sticky illustration, using the original photos and no duplicate project controls.
  const services = all('#services .service-card');
  const grid = one('#services .services-grid');
  const projects = all('.portfolio-card__image');
  let stage, current = -1;
  if (grid && projects.length >= 6) {
    const wrap = document.createElement('div');
    wrap.className = 'cu-showcase';
    grid.before(wrap);
    stage = decor(wrap,'cu-stage');
    wrap.append(grid);
  }
  const frames = '<path d="M12 34V12H34 M66 12H88V34 M88 66V88H66 M34 88H12V66"/>';
  const scenes = [
    frames+'<path d="M17 80Q25 18 80 24"/><circle cx="17" cy="80" r="2"/><circle cx="80" cy="24" r="2"/>',
    frames+'<circle cx="50" cy="50" r="14"/><path d="M45 50H55M50 45V55"/>',
    '<path d="M0 15H100M0 85H100" stroke-dasharray="5 3" stroke-width="4"/>',
    '<path d="M5 73H95M5 80H95M5 87H95" stroke-width="4" stroke-dasharray="14 1 23 2"/><path class="cu-head" d="M9 65V91" stroke="white"/>',
    Array.from({length:12},(_,i)=>'<path stroke-dasharray="1 5" d="M5 '+(18+i*6)+'h90"/>').join(''),
    '<rect x="12" y="55" width="76" height="32" rx="4" fill="#090f27aa"/><path d="M20 80L35 65L49 73L64 61L80 72"/><circle cx="35" cy="65" r="2"/>',
    '<rect x="12" y="22" width="68" height="50" rx="3"/><path d="M12 31H80M17 26H25"/><rect x="65" y="44" width="22" height="38" rx="3" fill="#07133399"/>'
  ];
  function showService(index) {
    if (!stage || index === current || !desktop.matches) return;
    services[current]?.classList.remove('cu-current');
    current = index;
    services[index].classList.add('cu-current');
    const src = [projects[1],one('.shoot-media img'),projects[4],projects[2],projects[3],projects[0],projects[5]][index];
    if (!src) return;
    const image = new Image();
    image.alt = '';
    image.src = src.src;
    stage.dataset.scene = index;
    stage.innerHTML = '<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width=".5">'+scenes[index]+'</svg>';
    stage.prepend(image);
  }
  services.forEach((el,i) => {
    el.addEventListener('focusin',()=>showService(i));
    el.addEventListener('pointerenter',()=>showService(i));
  });

  const rail = one('.portfolio-grid');
  if (rail) {
    rail.classList.add('cu-rail');
    const arrows = document.createElement('div');
    arrows.className = 'cu-arrows';
    rail.before(arrows);
    const prev = control(arrows,'Previous project','←');
    const next = control(arrows,'Next project','→');
    function update() {
      prev.disabled = rail.scrollLeft <= 1;
      next.disabled = rail.scrollLeft >= rail.scrollWidth - rail.clientWidth - 2;
      arrows.hidden = rail.scrollWidth <= rail.clientWidth + 1;
    }
    function move(direction) {
      const cards = Array.from(rail.children).filter(el=>el.offsetWidth);
      if (!cards.length) return;
      const start = cards[0].offsetLeft;
      const end = rail.scrollWidth - rail.clientWidth;
      const target = direction > 0 ? cards.find(c=>c.offsetLeft-start>rail.scrollLeft+2)
        : cards.slice().reverse().find(c=>c.offsetLeft-start<rail.scrollLeft-2);
      rail.scrollTo({left:target ? target.offsetLeft-start : direction>0 ? end : 0,behavior:still()?'instant':'smooth'});
    }
    prev.onclick = () => move(-1);
    next.onclick = () => move(1);
    rail.addEventListener('scroll',update,{passive:true});
    rail.addEventListener('keydown',event=>{
      if (['ArrowLeft','ArrowRight'].includes(event.key)) {
        event.preventDefault();
        move(event.key==='ArrowLeft'?-1:1);
      }
    });
    if ('ResizeObserver' in window) {
      const resize = new ResizeObserver(update);
      [rail,...rail.children].forEach(el=>resize.observe(el));
    }
    all('.filter-btn').forEach(btn=>btn.addEventListener('click',()=>{rail.scrollLeft=0; setTimeout(update,300)}));
    update();
  }

  const info = one('.contact-info');
  if (info) {
    // Orthographic graticule centred on 81° E. Sri Lanka is about 8° north.
    const gridLines = Array.from({length:7},(_,i)=>'<ellipse cx="100" cy="100" rx="'+(7+i*13)+'" ry="88"/><path d="M12 '+(34+i*22)+'h176"/>').join('');
    decor(info,'cu-globe','<svg viewBox="0 0 200 200"><defs><clipPath id="cu-sphere"><circle cx="100" cy="100" r="88"/></clipPath></defs><g transform="rotate(-16 100 100)"><g fill="none" stroke="currentColor" stroke-width=".55" opacity=".5" clip-path="url(#cu-sphere)"><circle cx="100" cy="100" r="88"/><g class="cu-meridians">'+gridLines+'</g></g><path fill="currentColor" opacity=".32" d="M48 43L66 35L83 41L90 52L109 57L118 53L132 69L135 85L121 76L113 66L103 75L97 86L91 80L85 64L74 60L69 69L58 75L51 62Z"/><circle cx="100" cy="88" r="3" fill="currentColor"/><circle class="cu-pin" cx="100" cy="88" r="7" stroke="currentColor" fill="none"/></g></svg>');
  }
  if (one('.site-footer')) decor(one('.site-footer'),'cu-sign','ZYNTRA STUDIO');

  // Highlight text ranges without replacing the About paragraphs or their links.
  const about = one('.about-copy');
  const words = [];
  if (about && window.Highlight && CSS.highlights) {
    for (const p of all('.about-copy p:not(.eyebrow)')) {
      const walker = document.createTreeWalker(p,NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        for (const word of node.data.matchAll(/\S+/g)) {
          const range = new Range();
          range.setStart(node,word.index);
          range.setEnd(node,word.index+word[0].length);
          words.push(range);
        }
      }
    }
  }
  let count = -1, pending = false, previousY = scrollY;
  const ticker = one('.ticker-track');
  const visible = new Set();
  const tracked = all('.hero,.cu-showcase,.ticker,.about-copy,#about,.site-footer,.personal-portfolio-card,.reviews-viewport,.starter-limited-offer-card,#process');
  function paint() {
    pending = false;
    if (document.hidden) return;
    if (stage && visible.has(stage.parentNode) && desktop.matches) {
      const distances = services.map(el=>{
        const r = el.getBoundingClientRect();
        return Math.abs(r.top+r.height/2-innerHeight*.5);
      });
      showService(distances.indexOf(Math.min(...distances)));
    }
    if (still()) return;
    if (visible.has(hero) && desktop.matches) {
      const p = clamp(-hero.getBoundingClientRect().top / hero.offsetHeight);
      hero.style.setProperty('--depth',p);
    }
    if (words.length && visible.has(about)) {
      const box = about.getBoundingClientRect();
      const end = Math.round(words.length*clamp((innerHeight*.77-box.top)/box.height));
      if (count!==end) {
        CSS.highlights.set('cu-lit',new Highlight(...words.slice(0,end)));
        count = end;
      }
    }
    if (visible.has(ticker?.parentNode) && previousY !== scrollY) {
      const animation = ticker.getAnimations()[0];
      animation?.updatePlaybackRate(scrollY>previousY ? 1 : -.75);
    }
    previousY = scrollY;
  }
  function schedule() {
    if (!pending) { pending = true; requestAnimationFrame(paint); }
  }
  if (window.IntersectionObserver) {
    const observer = new IntersectionObserver(entries=>{
      for (const {target,isIntersecting} of entries) {
        if (isIntersecting) visible.add(target); else visible.delete(target);
        target.classList.toggle('cu-away',!isIntersecting);
      }
      schedule();
    });
    tracked.forEach(el=>observer.observe(el));
  } else tracked.forEach(el=>visible.add(el));
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule);
  const ring = decor(document.body,'cu-ring');
  function point(event) {
    if (event.pointerType!=='mouse') return;
    const target = event.target;
    ring.style.translate = event.clientX+'px '+event.clientY+'px';
    ring.classList.toggle('cu-hover',!!target.closest('button,a,label'));
    ring.hidden = !!target.closest('input,textarea,select,.hero,.custom-package-builder__result,[data-shoot-quotation]');
    const card = target.closest('.package-card,.offer-card,.portfolio-card,.site-footer');
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty('--sx',100*(event.clientX-r.left)/r.width+'%');
    card.style.setProperty('--sy',100*(event.clientY-r.top)/r.height+'%');
  }
  function syncMotion() {
    ring.hidden = true;
    document.removeEventListener('pointermove',point);
    if (!still() && mouse.matches) document.addEventListener('pointermove',point,{passive:true});
    if (still() && words.length) { CSS.highlights.delete('cu-lit'); count=-1; }
    schedule();
  }
  document.addEventListener('pointerleave',()=>{ring.hidden=true});
  document.addEventListener('visibilitychange',syncMotion);
  reduced.addEventListener('change',syncMotion);
  mouse.addEventListener('change',syncMotion);
  syncMotion();
})();
