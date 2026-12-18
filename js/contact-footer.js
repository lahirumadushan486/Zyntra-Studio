(() => {
  'use strict';
  const contact = document.querySelector('#contact.contact-premium');
  const footer = document.querySelector('#studio-footer.cf-footer');
  if (!contact || !footer) return;
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const paused = () => reduced.matches || root.hasAttribute('data-still');
  const visible = new Set();
  const revealed = new WeakSet();
  const animations = new Map();
  const track = footer.querySelector('.cf-marquee__track');
  const group = track.firstElementChild;
  const duplicate = group.cloneNode(true);
  duplicate.setAttribute('aria-hidden','true');
  duplicate.inert = true;
  duplicate.querySelectorAll('a').forEach(link => link.tabIndex = -1);
  track.append(duplicate);
  footer.classList.add('cf-marquee-ready');
  const button = footer.querySelector('.cf-marquee__pause');
  button.addEventListener('click', () => {
    const stopped = footer.classList.toggle('cf-marquee-paused');
    button.setAttribute('aria-pressed', String(stopped));
    button.setAttribute('aria-label', stopped ? 'Play contact marquee' : 'Pause contact marquee');
    button.firstElementChild.textContent = stopped ? '▷' : 'Ⅱ';
  });
  const paths = ['M3 21V4h18v17M7 8h2m6 0h2M7 12h2m6 0h2M9 21v-5h6v5','M12 22s8-8 8-14a8 8 0 1 0-16 0c0 6 8 14 8 14Zm0-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8','M8 3 4 5c-2 8 7 17 15 15l2-4-6-3-2 2-4-4 2-2Z','M3 5h18v14H3Zm0 0 9 8 9-8','M12 8v5l4 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18','M3 12h18M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 0c-6 5-6 13 0 18 6-5 6-13 0-18'];
  contact.querySelectorAll('dt').forEach((label,index) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24'); svg.setAttribute('aria-hidden','true');
    const path = document.createElementNS(svg.namespaceURI,'path');
    path.setAttribute('d',paths[index]); svg.append(path); label.prepend(svg);
  });
  function sync() {
    footer.classList.toggle('cf-running',visible.has(footer) && !document.hidden && !paused());
    for (const [section,items] of animations) {
      for (const animation of items) {
        if (animation.playState === 'finished') continue;
        if (paused()) animation.finish();
        else if (visible.has(section) && !document.hidden) animation.play();
        else animation.pause();
      }
    }
  }
  function reveal(section) {
    if (revealed.has(section)) return;
    revealed.add(section);
    if (paused() || !Element.prototype.animate) return;
    const items = [];
    section.querySelectorAll('[data-cf-reveal]').forEach((element,index) => {
      items.push(element.animate([{opacity:0,translate:'0 20px',clipPath:'inset(0 0 100% 0)'},{opacity:1,translate:'none',clipPath:'inset(0)'}],{duration:750,delay:Math.min(400,index*75),easing:'cubic-bezier(.22,1,.36,1)',fill:'backwards'}));
    });
    animations.set(section,items);
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) { visible.add(entry.target); reveal(entry.target); }
        else visible.delete(entry.target);
      }
      sync();
    },{threshold:.05});
    [contact,footer].forEach(section => observer.observe(section));
    new IntersectionObserver(entries => footer.classList.toggle('cf-marquee-view',entries[0].isIntersecting),{threshold:0}).observe(footer.querySelector('.cf-marquee'));
  } else { visible.add(contact); visible.add(footer); sync(); }
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',sync);
  new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['data-still']});
})();
