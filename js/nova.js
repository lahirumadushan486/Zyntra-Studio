/* Nova 2027 — presentation only. All inputs and prices remain owned by the site. */
(() => {
  'use strict';
  const one = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const make = cls => Object.assign(document.createElement('div'), {className:cls});
  const geometry = [
    '<g transform="rotate(-19 150 80)"><rect x="48" y="24" width="120" height="115" rx="10" fill="currentColor"/><path d="M58 126L106 43l51 83Z" fill="#061639"/><circle cx="128" cy="78" r="25" fill="#9670ff"/></g><g transform="rotate(16 197 80)"><rect x="146" y="18" width="111" height="123" fill="#142d65" rx="8"/><path d="M159 123l41-85 41 85m-65-30h49" stroke-width="10" stroke="#fff"/><circle cx="161" cy="35" r="5" fill="#fa92db"/></g>',
    '<path d="M52 44V22h31m134 0h31v22m0 72v22h-31M83 138H52v-22"/><circle cx="150" cy="80" r="49"/><circle cx="150" cy="80" r="36"/><circle cx="150" cy="80" r="23" fill="#548aff77"/><path d="M150 18v22m0 80v22M88 80h22m80 0h22"/><circle cx="229" cy="40" r="5" fill="#ff728e" stroke="none"/>',
    '<g transform="rotate(-8 150 80)"><rect x="62" y="28" width="176" height="108" rx="10" fill="#142659"/><path d="M63 52h174M63 112h174" stroke-width="9" stroke-dasharray="10 9"/><path d="M136 63v38l34-19Z" fill="white"/></g>',
    '<path d="M31 38h238" stroke-dasharray="2 8" stroke-width="7"/><path d="M37 65h57m8 0h97m8 0h55" stroke-width="22"/><path d="M67 95h79m8 0h90" stroke="#9578ff" stroke-width="22"/><path d="M38 123h193" stroke-dasharray="3 3" stroke-width="12"/><path d="M171 26v114" stroke="white" stroke-width="3"/>',
    Array.from({length:12},(_,i)=>'<ellipse cx="150" cy="80" rx="79" ry="31" transform="rotate('+15*i+' 150 80)"/>').join(''),
    '<rect x="60" y="30" width="174" height="104" rx="15" fill="#18275b"/><path d="M77 112l33-38 35 16 64-49" stroke-width="5"/><circle cx="110" cy="74" r="6" fill="white"/><rect x="180" y="12" width="76" height="49" rx="17" fill="#6641ea"/><path d="M218 48q-25-19-11-23 6-2 11 5 5-7 11-5 14 4-11 23" fill="white" stroke="none"/>',
    '<rect x="38" y="16" width="200" height="124" rx="11" fill="#101d48"/><path d="M38 40h199M52 28h32" stroke-width="4" stroke-dasharray="5 3"/><path d="M57 65h68m-68 12h46m-46 14h58" stroke-width="5"/><rect x="55" y="107" width="38" height="13" rx="6" fill="currentColor"/><circle cx="174" cy="88" r="32" fill="#836bff"/><rect x="203" y="57" width="55" height="94" rx="9" fill="#172658"/><path d="M217 75h27m-27 9h18m-18 46h27" stroke-width="4"/>'
  ];
  all('#services .service-stack__card').forEach((card,i) => {
    const art = make('nova-art');
    art.setAttribute('aria-hidden','true');
    art.innerHTML = '<svg viewBox="0 0 300 160" stroke="currentColor" fill="none" stroke-width="2" stroke-linejoin="round">'+geometry[i]+'</svg>';
    card.prepend(art);
  });

  const symbols = [
    'M7 2h10v20H7zM10 5h4M11 19h2',
    'M3 3h13v7H3zM19 5v8H9v3m-2 0h4v6H7z',
    'M4 17 16 5l3 3L7 20zM17 2V1m4 5h2M8 7l-2-2',
    'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 6v6l4 2',
    'M3 7h5l2-3h4l2 3h5v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
    'M12 3v10M5 7h14M9 13h6l5 8M9 13l-5 8m8-7v7',
    'M20 10q0 5-8 12-8-7-8-12a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0'
  ];
  all('#mobile-shooting .mobile-shoot__includes li').forEach((item,i)=>{
    if (symbols[i]) item.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" width="25" height="25" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.6"><path d="'+symbols[i]+'"/></svg>');
  });
  // Keep the original submit element and live output inside their own form.
  const form = one('#custom-package-form');
  if (form) {
    const dedicatedBuilder = Boolean(form.closest('.builder-page'));
    const dock = make('nova-dock');
    const summary = one('.custom-package-builder__summary');
    const selected = make('nova-selected');
    summary.before(dock);
    dock.append(summary,selected,one('#custom-package-validation'),one('#custom-package-create'));
    // Mirror the generated quotation verbatim, clearing immediately on dirty state.
    const result = one('#custom-package-result');
    const price = make('nova-price');
    summary.after(price);
    const expand = document.createElement('details');
    const caption = document.createElement('summary');
    expand.append(caption,summary,selected);
    dock.prepend(expand);
    const narrow = matchMedia('(max-width:900px)');
    function setMode() {
      expand.open = dedicatedBuilder || !narrow.matches;
    }
    narrow.addEventListener('change',setMode);
    setMode();
    function showQuote() {
      caption.textContent = one('#custom-package-total-label').textContent;
      price.replaceChildren();
      if (result.hidden) return;
      price.append(one('#custom-card-total').textContent);
      if (!one('#custom-card-price-breakdown').hidden) {
        const discount = document.createElement('small');
        discount.textContent = one('#custom-card-coupon-label').textContent+' '+one('#custom-card-coupon-discount').textContent;
        price.append(discount);
      }
    }
    const quoteObserver = new MutationObserver(showQuote);
    quoteObserver.observe(result,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']});
    quoteObserver.observe(one('#custom-package-total-label'),{childList:true});
    showQuote();
    const rows = all('#custom-package-form [data-quantity-control]').filter(row=>row.closest('.custom-package-builder__service,.custom-package-builder__ai-video-option'));
    function refresh() {
      const items = [];
      for (const row of rows) {
        const input = row.querySelector('input');
        const title = row.parentElement.querySelector('h3,h4');
        const chosen = input.valueAsNumber > 0;
        row.parentElement.classList.toggle('nova-chosen',chosen);
        if (chosen && title) items.push(input.value+' × '+title.textContent.trim());
      }
      for (const label of form.querySelectorAll('.custom-package-builder__toggle:has(input:checked),.custom-package-builder__platform:has(input:checked)')) {
        const shown = dedicatedBuilder ? !label.closest('[hidden]') : label.getClientRects().length;
        if (shown) items.push(label.textContent.trim() || label.querySelector('input').value);
      }
      selected.replaceChildren(...items.map(text=>Object.assign(document.createElement('span'),{textContent:text})));
    }
    let frame;
    function schedule() {
      if (!frame) frame=requestAnimationFrame(()=>{frame=0;refresh()});
    }
    for (const type of ['input','change','click','reset']) form.addEventListener(type,schedule,{passive:true});
    addEventListener('pageshow',schedule);
    schedule();

    // Retire the compact dock to its in-flow slot whenever it would cover an input.
    if (!dedicatedBuilder && 'IntersectionObserver' in window) {
      const controls = new Set();
      let pending = 0;
      function place() {
        pending = 0;
        const bottom = innerHeight - 86;
        const top = bottom - dock.offsetHeight;
        const bounds = form.getBoundingClientRect();
        const available = narrow.matches && !expand.open && innerHeight > 600 &&
          bounds.top < top - 100 && bounds.bottom > bottom && !form.querySelector('fieldset:focus-within') &&
          (!window.visualViewport || visualViewport.height >= innerHeight - 60);
        const blocked = available && [...controls].some(el => {
          const r = el.getBoundingClientRect();
          return r.bottom > top - 8 && r.top < bottom + 8;
        });
        dock.classList.toggle('nova-pin',available && !blocked);
      }
      function requestPlace() {
        if (!pending) pending=requestAnimationFrame(place);
      }
      const watch = new IntersectionObserver(entries=>{
        for (const entry of entries) {
          if(entry.isIntersecting) controls.add(entry.target); else controls.delete(entry.target);
        }
        requestPlace();
      },{rootMargin:'150px'});
      form.querySelectorAll('fieldset :is(button,input,select,textarea,label)').forEach(el=>watch.observe(el));
      const area = new IntersectionObserver(([entry])=>{
        for (const type of ['resize','scroll']) {
          if (entry.isIntersecting && narrow.matches) addEventListener(type,requestPlace,{passive:true});
          else removeEventListener(type,requestPlace);
        }
        requestPlace();
      });
      area.observe(form);
      narrow.addEventListener('change',()=>{area.unobserve(form);area.observe(form)});
      expand.addEventListener('toggle',()=>{
        if (expand.open && narrow.matches && dock.classList.contains('nova-pin')) {
          dock.classList.remove('nova-pin');
          dock.scrollIntoView({block:'nearest',behavior:'instant'});
        }
        requestPlace();
      });
      window.visualViewport?.addEventListener('resize',requestPlace);
      for (const type of ['focusin','focusout','input','change']) form.addEventListener(type,requestPlace);
    }
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries=>{
      for(const entry of entries) entry.target.classList.toggle('nova-live',entry.isIntersecting);
    });
    all('#mobile-shooting .shoot-media,.site-footer,.offers-preview,.duo-promo').forEach(el=>observer.observe(el));
  }
})();
