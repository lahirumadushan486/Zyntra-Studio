(() => {
  'use strict';

  const section = document.querySelector('#packages');
  if (!section) return;
  const records = new Map(PACKAGE_CHAT_DATA.filter(record => record.active).map(record => [record.id, record]));
  const aliases = {
    'budget-monthly': 'starter', 'starter-package': 'starter', 'growth-package': 'growth',
    'unlimited-elite': 'business-duo', 'unlimited-elite-package': 'business-duo',
    'business-duo-package': 'business-duo'
  };
  const fixed = ['custom-creative-project', 'monthly-video-editing', 'ai-video-plan-a', 'ai-video-plan-b', 'facebook-management'];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const canAnimate = () => !reduced.matches && !root.hasAttribute('data-still') && !document.hidden;
  const easing = 'cubic-bezier(.22, 1, .36, 1)';
  const isKnown = id => records.has(id) || fixed.includes(id);
  function normalize(value) {
    const id = String(value || '').trim().toLowerCase().replace(/\s+/g, '-').replace(/^offer-(?=business-duo|unlimited-elite)/, '');
    return Object.hasOwn(aliases, id) ? aliases[id] : id;
  }

  function node(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (typeof text === 'string') element.textContent = text;
    return element;
  }

  function label(record) {
    return record.id === 'starter' ? 'Popular' : record.offerLabel || record.badge;
  }

  function Price(amount, period) {
    const price = node('span', 'catalogue-amount', amount);
    const billing = period ? node('span', 'catalogue-period', ' / ' + period.replace(/^\s*\/\s*/, '')) : null;
    return billing ? [price, billing] : [price];
  }

  const entranceAnimations = new Set();
  const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      observer.unobserve(entry.target);
      if (!canAnimate() || !entry.target.animate) return;
      const item = entry.target;
      const line = item.hasAttribute('data-catalogue-line');
      const delay = Number(item.dataset.catalogueDelay || 0);
      const animation = item.animate(line ? [
        {translate: '0 64px'}, {translate: 'none'}
      ] : [
        {opacity: .15, translate: '0 25px', scale: .97},
        {opacity: 1, translate: 'none', scale: 1}
      ], {duration: line ? 790 : 560, delay, easing, fill: 'backwards'});
      entranceAnimations.add(animation);
      const clear = () => entranceAnimations.delete(animation);
      animation.finished.then(clear, clear);
      const amount = item.querySelector('.catalogue-preview-price .catalogue-amount');
      if (amount) {
        const price = amount.animate([{translate: '0 100%'}, {translate: 'none'}],
          {duration: 590, delay: delay + 85, easing, fill: 'backwards'});
        entranceAnimations.add(price);
        const clearPrice = () => entranceAnimations.delete(price);
        price.finished.then(clearPrice, clearPrice);
      }
    });
  }, {threshold: .1}) : null;

  function observeEntrance(parent) {
    parent.querySelectorAll('[data-catalogue-line]').forEach((item,index) => {
      item.dataset.catalogueDelay = String(index * 100);
      observer?.observe(item);
    });
    parent.querySelectorAll('[data-catalogue-enter]').forEach((item,index) => {
      item.dataset.catalogueDelay = String((index % 4) * 100);
      observer?.observe(item);
    });
  }

  const params = new URLSearchParams(location.search);
  const hash = location.hash.slice(1);
  const page = document.body.dataset.page;
  if (page === 'home') {
    const linked = normalize(params.get('package'));
    const duoAlias = [params.get('offer'), hash].some(value => normalize(value) === 'business-duo');
    if (isKnown(linked) || duoAlias || hash === 'packages-full') {
      const destination = new URL('packages.html', location.href);
      destination.search = location.search;
      if (isKnown(linked) || duoAlias) destination.searchParams.set('package', isKnown(linked) ? linked : 'business-duo');
      if (duoAlias) destination.searchParams.delete('offer');
      destination.hash = 'packages';
      location.replace(destination.href);
      return;
    }

    section.querySelectorAll('[data-preview-package]').forEach(link => {
      const record = records.get(link.dataset.previewPackage);
      if (!record) {
        link.hidden = true;
        return;
      }
      const price = link.querySelector('.catalogue-preview-price');
      price.replaceChildren(...Price(record.price, record.billingPeriod));
      const badge = link.querySelector('.catalogue-badge');
      badge.textContent = label(record);
      badge.hidden = !badge.textContent;
    });
    observeEntrance(section);
    const cancelEntrance = () => {
      if (!canAnimate()) entranceAnimations.forEach(animation => animation.cancel());
    };
    reduced.addEventListener('change', cancelEntrance);
    new MutationObserver(cancelEntrance).observe(root, {attributes: true, attributeFilter: ['data-still']});
    document.addEventListener('visibilitychange', cancelEntrance);
    return;
  }

  const list = section.querySelector('.catalogue-list');
  if (!list) return;
  const filters = [...section.querySelectorAll('[data-catalogue-filter]')];
  const support = window.ZyntraPackageCatalogue;
  const animations = new Map();
  let openRow = null;
  let filter = 'all';

  function priceLine(amount, period) {
    const price = node('p', 'price', amount);
    if (period) price.append(node('span', '', ' / ' + period));
    return price;
  }

  function summaryFor(name) {
    const summary = node('summary');
    summary.append(node('span', 'catalogue-summary-title', name), node('span', 'catalogue-summary-price'),
      node('span', 'catalogue-platforms'), node('span', 'catalogue-view', 'View Details'));
    const arrow = node('span', 'catalogue-chevron', '↘');
    arrow.setAttribute('aria-hidden', 'true');
    summary.append(arrow);
    return summary;
  }

  function createRow(slot, title, price) {
    const row = node('details', 'catalogue-item');
    row.id = slot.dataset.catalogueSlot;
    row.dataset.category = slot.dataset.category;
    row.setAttribute('data-catalogue-enter', '');
    const card = node('article', 'package-card');
    card.dataset.packageId = row.id;
    card.append(node('h3', '', title), price);
    row.append(summaryFor(title), card);
    return {row, card};
  }

  function populateAssistantRow(slot, plan) {
    const {row,card} = createRow(slot, plan.displayName + ' Package', priceLine(plan.price, plan.billingPeriod));
    if (plan.originalPrice) {
      const original = node('p', 'catalogue-original', 'Original price ');
      original.append(node('del', '', plan.originalPrice + ' / ' + plan.billingPeriod));
      if (plan.discount) original.append(node('span', '', ' · ' + plan.discount));
      card.append(original);
    }
    if (plan.subtitle) card.append(node('p', 'catalogue-copy-line', plan.subtitle));
    if (plan.highlight) card.append(node('p', 'catalogue-copy-line', plan.highlight));
    card.append(node('p', 'catalogue-copy-line', plan.shortDescription), node('h4', '', 'What’s Included'));
    const features = node('ul');
    plan.features.forEach(item => features.append(node('li', '', item)));
    card.append(features);
    [plan.allowanceNote,plan.splitExample,plan.allocationNote,plan.scopeNote,plan.campaignNote,plan.advertisingNote].filter(Boolean)
      .forEach(note => card.append(node('p', 'package-note', note)));
    if (plan.note) {
      const note = node('div', 'catalogue-note');
      note.append(node('strong', '', plan.noteLabel), node('p', '', plan.note));
      card.append(note);
    }
    const choose = node('a', 'btn pkg-whatsapp', 'Choose ' + plan.displayName + ' Package');
    choose.href = support.buildWhatsappUrl(plan);
    choose.target = '_blank';
    choose.rel = 'noopener noreferrer';
    // The link uses the Assistant’s WhatsApp URL directly. The generic button handler is for static packages.
    choose.classList.replace('pkg-whatsapp', 'catalogue-direct-choice');
    card.append(choose);
    slot.replaceWith(row);
    setupRow(row, plan);
  }

  function setupRow(row, record, options = {}) {
    const summary = row.querySelector('summary');
    const card = row.querySelector('.package-card');
    const existingPrice = card.querySelector('.price');
    const period = record?.billingPeriod || existingPrice.querySelector('span')?.textContent;
    const amount = record?.price || (period ? existingPrice.textContent.replace(period, '').trim() : existingPrice.textContent.trim());
    summary.querySelector('.catalogue-summary-price').replaceChildren(...Price(amount, period));
    const badgeText = options.badge || (record && label(record));
    if (badgeText) summary.querySelector('.catalogue-summary-title').prepend(node('span', 'catalogue-badge', badgeText));
    const names = options.platforms || record?.platforms;
    if (names && support) summary.querySelector('.catalogue-platforms').append(support.createPlatformRow(names));
    card.inert = true;
    row.hidden = filter !== 'all' && filter !== row.dataset.category;

    summary.addEventListener('click', event => {
      event.preventDefault();
      setOpen(openRow === row ? null : row, true);
    });
    row.addEventListener('catalogue-reveal', () => {
      if (row.hidden) applyFilter('all', false);
      setOpen(row, false);
    });
  }

  function settle(row, expand) {
    const article = row.querySelector('.package-card');
    animations.get(row)?.cancel();
    animations.delete(row);
    article.style.removeProperty('overflow');
    row.open = expand;
    article.inert = !expand;
  }

  function resizeRow(row, expand, smooth) {
    const card = row.querySelector('.package-card');
    const currentHeight = row.open ? card.getBoundingClientRect().height : 0;
    animations.get(row)?.cancel();
    row.dataset.expanded = String(expand);
    row.querySelector('.catalogue-view').textContent = expand ? 'Hide Details' : 'View Details';
    card.inert = !expand;
    if (expand) row.open = true;
    if (!smooth || !canAnimate() || !card.animate || row.hidden) {
      settle(row, expand);
      return;
    }
    const height = expand ? card.getBoundingClientRect().height : 0;
    card.style.overflow = 'clip';
    const animation = card.animate([
      {height: currentHeight + 'px', opacity: currentHeight ? 1 : .2},
      {height: height + 'px', opacity: expand ? 1 : 0}
    ], {duration: 420, easing, fill: 'both'});
    animations.set(row, animation);
    if (expand && !currentHeight) {
      Array.from(card.children).forEach((element,index) => {
        const reveal = element.animate([{opacity: .35, translate: '0 8px'}, {opacity: 1, translate: 'none'}],
          {duration: 300, delay: Math.min(index, 5) * 18, easing, fill: 'backwards'});
        entranceAnimations.add(reveal);
        const clear = () => entranceAnimations.delete(reveal);
        reveal.finished.then(clear, clear);
      });
    }
    animation.finished.then(() => {
      if (animations.get(row) === animation) settle(row, expand);
    }, () => {});
  }

  function setOpen(row, smooth) {
    if (openRow === row) return;
    const previous = openRow;
    openRow = row;
    if (previous) resizeRow(previous, false, smooth);
    if (row) resizeRow(row, true, smooth);
  }

  function applyFilter(category, smooth) {
    filter = category;
    filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.catalogueFilter === category)));
    list.querySelectorAll('.catalogue-item').forEach(row => {
      const hidden = category !== 'all' && row.dataset.category !== category;
      if (hidden && openRow === row) setOpen(null, false);
      row.hidden = hidden;
      if (!hidden && smooth && canAnimate() && row.animate) {
        const animation = row.animate([{opacity: .36, translate: '0 7px'}, {opacity: 1, translate: 'none'}], {duration: 240, easing});
        entranceAnimations.add(animation);
        const clear = () => entranceAnimations.delete(animation);
        animation.finished.then(clear, clear);
      }
    });
  }

  list.querySelectorAll('.catalogue-item').forEach(row => {
    const plan = records.get(row.id);
    const card = row.querySelector('.package-card');
    if (plan && row.id === 'starter-trial') {
      card.querySelector('.price').replaceWith(priceLine(plan.price, plan.billingPeriod));
      card.querySelector('ul').before(node('p', 'catalogue-copy-line', plan.shortDescription));
    }
    if (plan && row.id === 'starter') {
      card.querySelector('ul').before(node('p', 'catalogue-copy-line', plan.shortDescription));
      if (plan.note) card.querySelector('button').before(node('p', 'package-note', plan.note));
    }
    setupRow(row, plan);
  });
  list.querySelectorAll('template[data-catalogue-slot]').forEach(slot => {
    const plan = records.get(slot.dataset.catalogueSlot);
    if (plan && support) populateAssistantRow(slot,plan);
  });

  // This offer stays maintained on the Offers page. Read its existing record without duplicating its price or terms.
  const facebook = list.querySelector('template[data-catalogue-slot="facebook-management"]');
  if (facebook) fetch('offers.html').then(response => {
    if (!response.ok) throw new Error('Offer source unavailable');
    return response.text();
  }).then(markup => {
    const offer = new DOMParser().parseFromString(markup,'text/html').getElementById('offer-facebook-management');
    if (!offer) return;
    const title = offer.querySelector('h2').textContent;
    const offerPrice = offer.querySelector('.offer-price');
    const period = offerPrice.querySelector('span').textContent.trim().replace(/^\/\s*/, '');
    const {row,card} = createRow(facebook,title,priceLine(offerPrice.querySelector('strong').textContent,period));
    card.append(node('p','catalogue-copy-line',offer.querySelector('.offer-highlight').textContent));
    const features = node('ul');
    offer.querySelectorAll('.offer-features li').forEach(item => features.append(node('li','',item.textContent)));
    card.append(features,node('p','package-note',offer.querySelector('.offer-note').textContent));
    const choose = node('a','btn catalogue-direct-choice',offer.querySelector('.offer-card__cta').textContent);
    choose.href = offer.querySelector('.offer-card__cta').getAttribute('href');
    choose.target = '_blank';
    choose.rel = 'noopener noreferrer';
    card.append(choose);
    facebook.replaceWith(row);
    setupRow(row, null, {badge: offer.querySelector('.offer-badge').textContent, platforms:['Facebook']});
    observer?.observe(row);
  }).catch(() => {
    const fallback = node('a','catalogue-secondary','View Full Facebook Management on the Offers page');
    fallback.href = 'offers.html?offer=facebook-management#offers';
    facebook.replaceWith(fallback);
  });

  filters.forEach(button => button.addEventListener('click', () => {
    if (filter !== button.dataset.catalogueFilter) applyFilter(button.dataset.catalogueFilter, true);
  }));
  section.querySelector('.catalogue-filters').hidden = false;

  function applyAlias() {
    const requested = new URLSearchParams(location.search).get('package') || location.hash.slice(1);
    const id = normalize(requested);
    if (!isKnown(id)) return;
    if (!params.get('package')) {
      const row = document.getElementById(id);
      if (row?.classList.contains('catalogue-item')) row.dispatchEvent(new Event('catalogue-reveal'));
    } else if (requested !== id) {
      const url = new URL(location.href);
      url.searchParams.set('package', id);
      history.replaceState(null, '', url);
    }
  }
  applyAlias();
  addEventListener('hashchange', applyAlias);
  observeEntrance(section);
  const stopMotion = () => {
    if (canAnimate()) return;
    animations.forEach((animation,row) => settle(row, row === openRow));
    entranceAnimations.forEach(animation => animation.cancel());
  };
  reduced.addEventListener('change', stopMotion);
  new MutationObserver(stopMotion).observe(root, {attributes: true, attributeFilter: ['data-still']});
  document.addEventListener('visibilitychange', stopMotion);
})();

