/* Presentation and mobile navigation for the Special Offers route. */
(() => {
  'use strict';
  if (document.body.dataset.page !== 'offers') return;

  const section = document.querySelector('#offers');
  const track = section.querySelector('.offers-grid');
  const cards = [...track.querySelectorAll('.offer-card')];
  const navigation = section.querySelector('.offers-navigation');
  const previous = navigation.querySelector('[data-offers-previous]');
  const next = navigation.querySelector('[data-offers-next]');
  const position = navigation.querySelector('[data-offers-position]');
  const mobile = matchMedia('(max-width: 700px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const still = () => reduced.matches || root.hasAttribute('data-still') || document.hidden;
  const entrances = new Set();

  // The catalogue owns enquiry formatting and the active package records.
  const limited = typeof PACKAGE_CHAT_DATA === 'undefined' ? null :
    PACKAGE_CHAT_DATA.find(item => item.id === 'starter-limited-offer' && item.active);
  const catalogue = window.ZyntraPackageCatalogue;
  const limitedCard = section.querySelector('#offer-starter-limited-offer');
  if (limited && catalogue) {
    limitedCard.querySelector('h2').textContent = limited.name;
    limitedCard.querySelector('.offer-variant').textContent = limited.displayName;
    limitedCard.querySelector('.offer-badge').textContent = limited.badge + ' · ' + limited.offerLabel;
    limitedCard.querySelector('.offer-price strong').textContent = limited.price;
    limitedCard.querySelector('.offer-price span').textContent = '/ ' + limited.billingPeriod;
    limitedCard.querySelector('.offer-comparison del').textContent = limited.originalPrice + ' / ' + limited.billingPeriod;
    limitedCard.querySelector('.offer-comparison > span:last-child').textContent = limited.discount;
    limitedCard.querySelector('.offer-platforms').replaceWith(catalogue.createPlatformRow(limited.platforms));
    limitedCard.querySelector('.offer-description').textContent = limited.shortDescription;
    limitedCard.querySelector('.offer-features').replaceChildren(...limited.features.map(feature => {
      const row = document.createElement('li');
      row.textContent = feature;
      return row;
    }));
    limitedCard.querySelector('.offer-note').textContent = limited.advertisingNote;
    const customisation = limitedCard.querySelector('.offer-customisation');
    const noteLabel = document.createElement('strong');
    noteLabel.textContent = limited.noteLabel;
    customisation.replaceChildren(noteLabel, document.createTextNode(limited.note));
    limitedCard.querySelector('.offer-card__cta').href = catalogue.buildWhatsappUrl(limited);
    limitedCard.querySelector('[data-offer-share]').dataset.offerShareText = [
      'Zyntra Studio — ' + limited.displayName, limited.badge, limited.offerLabel,
      '', limited.price + ' / ' + limited.billingPeriod,
      'Original price: ' + limited.originalPrice + ' / ' + limited.billingPeriod,
      limited.discount, '', 'Managed platforms: ' + limited.platforms.join(' · '),
      '', 'Package includes:', ...limited.features.map(feature => '- ' + feature),
      '', limited.advertisingNote, limited.note, '', 'Call / WhatsApp: 070 600 4033'
    ].join('\n');
  }

  const requested = new URLSearchParams(location.search).get('offer');
  let active = Math.max(0, cards.findIndex(card =>
    card.querySelector('[data-offer-share]').dataset.offerShare === requested ||
    '#' + card.id === location.hash));
  let scrollFrame = 0;
  let resizeFrame = 0;
  let resizing = false;

  function updateNavigation() {
    position.textContent = String(active + 1).padStart(2, '0');
    previous.disabled = active === 0;
    next.disabled = active === cards.length - 1;
  }

  function cardOffset(index) {
    return cards[index].getBoundingClientRect().left - cards[0].getBoundingClientRect().left;
  }

  function select(index, smooth = true) {
    active = Math.max(0, Math.min(cards.length - 1, index));
    updateNavigation();
    if (mobile.matches) {
      track.scrollTo({ left: cardOffset(active), behavior: smooth && !still() ? 'smooth' : 'instant' });
    }
  }

  previous.addEventListener('click', () => select(active - 1));
  next.addEventListener('click', () => select(active + 1));
  track.addEventListener('scroll', () => {
    if (scrollFrame || resizing || !mobile.matches) return;
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0;
      if (resizing) return;
      const distances = cards.map((card, index) => Math.abs(cardOffset(index) - track.scrollLeft));
      active = distances.indexOf(Math.min(...distances));
      updateNavigation();
    });
  }, { passive: true });

  track.addEventListener('keydown', event => {
    if (!mobile.matches || !event.target.matches('.offer-card')) return;
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const destination = { ArrowLeft: active - 1, ArrowRight: active + 1, Home: 0, End: cards.length - 1 };
    select(destination[event.key]);
    cards[active].focus({ preventScroll: true });
  });

  track.addEventListener('focusin', event => {
    const card = event.target.closest('.offer-card');
    if (card && cards.indexOf(card) !== active) select(cards.indexOf(card), false);
  });

  function restorePosition() {
    resizing = true;
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => {
      select(active, false);
      resizeFrame = requestAnimationFrame(() => { resizing = false; });
    });
  }
  if ('ResizeObserver' in window) new ResizeObserver(restorePosition).observe(track);
  else addEventListener('resize', restorePosition, { passive: true });
  mobile.addEventListener('change', restorePosition);
  navigation.hidden = false;
  updateNavigation();
  restorePosition();

  function animate(element, frames, options) {
    if (still() || !element.animate) return;
    const animation = element.animate(frames, { duration: 650, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards', ...options });
    entrances.add(animation);
    animation.finished.then(() => entrances.delete(animation), () => entrances.delete(animation));
  }

  function reveal(target) {
    if (target.matches('.offer-card')) {
      const index = cards.indexOf(target);
      const origin = index === 0 ? 'translateX(-24px) scale(.98)' :
        index === 2 ? 'translateX(24px) scale(.98)' : 'translateY(28px) scale(.98)';
      animate(target, [
        { opacity: 0, transform: origin, clipPath: index === 1 ? 'inset(12% 0 0 round 22px)' : 'inset(0 round 22px)' },
        { opacity: 1, transform: 'none', clipPath: 'inset(0 round 22px)' }
      ], { delay: index * 80 });
      const content = target.querySelectorAll('.offer-badge, .offer-icon, h2, .offer-price, .offer-features, .offer-card__actions');
      content.forEach((element, step) => {
        const frames = element.matches('.offer-price') ?
          [{ opacity: 0, clipPath: 'inset(0 0 100%)', translate: '0 10px' }, { opacity: 1, clipPath: 'inset(0)', translate: '0 0' }] :
          [{ opacity: 0, translate: '0 10px' }, { opacity: 1, translate: '0 0' }];
        animate(element, frames, { duration: 500, delay: index * 80 + step * 55 });
      });
    } else if (target.matches('.offers-page-header')) {
      target.querySelectorAll('.eyebrow, h1 span, p:last-of-type').forEach((line, index) => {
        animate(line, [{ opacity: 0, translate: '0 14px', clipPath: 'inset(0 0 100%)' },
          { opacity: 1, translate: '0 0', clipPath: 'inset(0)' }], { delay: index * 90 });
      });
      animate(target.querySelector('.offers-divider'), [{ scale: '0 1' }, { scale: '1 1' }], { duration: 800 });
    } else {
      animate(target, [{ opacity: 0, translate: '0 16px' }, { opacity: 1, translate: '0 0' }]);
    }
  }

  const seen = new WeakSet();
  const targets = [...cards, section.querySelector('.offers-page-header'), section.querySelector('.offers-final-cta')];
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        entry.target.classList.toggle('is-in-view', entry.isIntersecting);
        if (entry.isIntersecting && !seen.has(entry.target)) {
          seen.add(entry.target);
          reveal(entry.target);
        }
      }
    }, { threshold: .12 });
    targets.forEach(target => observer.observe(target));
  } else targets.forEach(target => target.classList.add('is-in-view'));

  function syncMotion() {
    if (still()) entrances.forEach(animation => animation.cancel());
  }
  new MutationObserver(syncMotion).observe(root, { attributes: true, attributeFilter: ['data-still'] });
  reduced.addEventListener('change', syncMotion);
  document.addEventListener('visibilitychange', syncMotion);
})();
