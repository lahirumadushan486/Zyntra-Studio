(() => {
  'use strict';
  const faq = document.querySelector('#faq.compact-faq');
  const story = document.querySelector('#brand-story.brand-story');
  if (!faq || !story) return;
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const paused = () => reduced.matches || root.hasAttribute('data-still');
  const questions = [...faq.querySelectorAll('.faq-question')];
  const folds = new Map();
  const entrances = new Map();
  const seen = new WeakSet();
  const visible = new Set();
  function settle(panel, open) {
    folds.get(panel)?.cancel();
    folds.delete(panel);
    panel.hidden = !open;
    panel.inert = !open;
  }
  function toggle(question, open) {
    const panel = document.getElementById(question.getAttribute('aria-controls'));
    const currentHeight = panel.hidden ? 0 : panel.getBoundingClientRect().height;
    const opacity = panel.hidden ? 0 : +getComputedStyle(panel).opacity;
    question.setAttribute('aria-expanded',String(open));
    folds.get(panel)?.cancel();
    if (paused() || document.hidden || !visible.has(faq) || !panel.animate) { settle(panel,open); return; }
    panel.hidden = false;
    panel.inert = !open;
    const animation = panel.animate([{height:currentHeight+'px',opacity},{height:(open ? panel.scrollHeight : 0)+'px',opacity:open ? 1 : 0}],{duration:320,easing:'cubic-bezier(.22,1,.36,1)',fill:'both'});
    folds.set(panel,animation);
    animation.onfinish = () => {
      if (folds.get(panel) === animation) settle(panel,open);
    };
  }
  questions.forEach((question,index) => {
    document.getElementById(question.getAttribute('aria-controls')).inert = true;
    question.addEventListener('click',() => {
      const open = question.getAttribute('aria-expanded') !== 'true';
      questions.forEach(other => {
        if (other !== question && other.getAttribute('aria-expanded') === 'true') toggle(other,false);
      });
      toggle(question,open);
    });
    question.addEventListener('keydown',event => {
      const destinations = {ArrowDown:(index+1)%questions.length,ArrowUp:(index+questions.length-1)%questions.length,Home:0,End:questions.length-1};
      if (!(event.key in destinations)) return;
      event.preventDefault();
      questions[destinations[event.key]].focus();
    });
  });
  function sync() {
    story.classList.toggle('faq-story-running',visible.has(story) && !document.hidden && !paused());
    if (paused() || document.hidden || !visible.has(faq)) {
      questions.forEach(question => {
        const panel = document.getElementById(question.getAttribute('aria-controls'));
        if (folds.has(panel)) settle(panel,question.getAttribute('aria-expanded') === 'true');
      });
    }
    for (const [section,animations] of entrances) {
      animations.forEach(animation => {
        if (animation.playState === 'finished') return;
        if (paused()) animation.finish();
        else if (visible.has(section) && !document.hidden) animation.play();
        else animation.pause();
      });
    }
  }
  function reveal(section) {
    if (seen.has(section)) return;
    seen.add(section);
    if (paused() || !Element.prototype.animate) return;
    const animations = [];
    section.querySelectorAll('[data-faq-story-reveal]').forEach((element,index) => {
      animations.push(element.animate([{opacity:0,translate:'0 15px'},{opacity:1,translate:'none'}],{duration:650,delay:Math.min(index*65,390),easing:'cubic-bezier(.22,1,.36,1)',fill:'backwards'}));
    });
    entrances.set(section,animations);
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) { visible.add(entry.target); reveal(entry.target); }
        else visible.delete(entry.target);
      });
      sync();
    },{threshold:.1}).observe(faq);
    new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) { visible.add(story); reveal(story); }
      else visible.delete(story);
      sync();
    },{threshold:.1}).observe(story);
  } else { visible.add(faq); visible.add(story); sync(); }
  reduced.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['data-still']});
})();
