/* Zyntra Package Assistant — manually guided package information. */

// PACKAGE CHAT DATA START
// Edit package names, prices, descriptions, features, notes or active status here.
// Only records with active: true are displayed in the assistant.
const PACKAGE_CHAT_DATA = [
  {
    id: 'starter-trial',
    name: 'STARTER TRIAL PACKAGE',
    displayName: 'Starter Trial',
    price: 'Rs. 8,000',
    billingPeriod: 'Month',
    badge: 'New Client Offer',
    theme: 'cyan',
    accent: '#54d8ff',
    shortDescription: 'Experience the quality of Zyntra Studio’s creative services with an affordable starter plan designed for new clients.',
    features: [
      '05 Creative Social Media Posts',
      '02 Basic Edited Videos — Up to 30 Seconds Each',
      'Monthly Performance Report'
    ],
    noteLabel: 'Important note',
    note: 'Available exclusively to new clients for the first one month.',
    active: true
  },
  {
    id: 'starter-limited-offer',
    name: 'STARTER PACKAGE',
    displayName: 'Starter Limited Offer',
    selectionName: 'Starter - Limited Offer',
    enquiryName: 'Starter Limited Offer',
    enquiryPrice: 'Rs.13,000',
    price: 'Rs. 13,000',
    originalPrice: 'Rs. 18,000',
    billingPeriod: 'Month',
    discount: '27.78% OFF',
    platforms: ['Facebook', 'Instagram'],
    badge: 'NEW',
    offerLabel: 'LIMITED TIME OFFER',
    theme: 'emerald',
    accent: '#2fd6a2',
    shortDescription: 'An affordable monthly package combining creative content, Facebook and Instagram management, and two ad campaigns.',
    features: [
      '06 Social Media Posts (Static)',
      '02 Short Videos ( Up to 30 Seconds Each )',
      'Advanced Facebook & Instagram Management',
      '02 Ad Campaigns per Month',
      'Caption Writing & Content Uploading',
      'FREE Marketing Consultancy',
      'FREE Special-Day Posts (e.g. Poya Day)'
    ],
    advertisingNote: 'Advertising budget is paid separately by the client.',
    noteLabel: 'Customisation note',
    note: 'Need something different? Every package can be customised to suit your business.',
    active: true
  },
  {
    id: 'starter',
    name: 'STARTER PACKAGE',
    displayName: 'Starter',
    selectionName: 'Existing Starter',
    price: 'Rs. 21,000',
    billingPeriod: 'Month',
    platforms: ['Facebook', 'Instagram'],
    badge: 'Starter',
    theme: 'orange',
    accent: '#ff9b54',
    shortDescription: 'A practical monthly content package for small businesses starting their social media journey.',
    features: [
      '10 Social Media Posts (Static)',
      '02 Short Videos/Reels (30–60 Seconds)',
      'Advanced Facebook & Instagram Management',
      'Month-Long Ads Management & Audience Targeting',
      'Caption Writing & Content Uploading',
      'FREE Marketing Consultancy',
      'FREE Special-Day Posts (e.g. Poya Day)'
    ],
    advertisingNote: 'Advertising budget is charged separately.',
    noteLabel: 'Customisation note',
    note: 'Need something different? Every package can be customised to suit your business.',
    active: true
  },
  {
    id: 'essential',
    name: 'ESSENTIAL PACKAGE',
    displayName: 'Essential',
    price: 'Rs. 31,500',
    billingPeriod: 'Month',
    platforms: ['Facebook', 'Instagram', 'TikTok'],
    badge: 'Essential',
    theme: 'magenta',
    accent: '#c86bff',
    shortDescription: 'A balanced monthly content solution for businesses that need consistent posts and video content.',
    features: [
      '15 Social Media Posts (Static)',
      '04 Short Videos/Reels (30–60 Seconds)',
      'Advanced Social Media Management',
      'Advanced Ad Campaign Management & Audience Targeting',
      'Caption Writing & Content Uploading',
      'FREE Marketing Consultancy',
      'FREE Special-Day Posts (e.g. Poya Day)'
    ],
    advertisingNote: 'Advertising budget is charged separately.',
    noteLabel: 'Customisation note',
    note: 'Need something different? Every package can be customised to suit your business.',
    active: true
  },
  {
    id: 'growth',
    name: 'GROWTH PACKAGE',
    displayName: 'Growth',
    price: 'Rs. 42,000',
    billingPeriod: 'Month',
    platforms: ['Facebook', 'Instagram', 'TikTok'],
    badge: 'Most Popular',
    theme: 'gold',
    accent: '#ffd45c',
    shortDescription: 'A complete monthly content management package designed to improve brand consistency, engagement and growth.',
    features: [
      '12 Social Media Posts (Static)',
      '08 Short Videos/Reels (30–60 Seconds)',
      'Advanced Social Media Management',
      'Advanced Ad Campaign Management & Audience Targeting',
      'Caption Writing & Content Uploading',
      'FREE Marketing Consultancy',
      'FREE Special Day Posts (e.g. Poya Day)'
    ],
    advertisingNote: 'Advertising budget is charged separately.',
    noteLabel: 'Customisation note',
    note: 'Need something different? Every package can be customised to suit your business.',
    active: true
  },
  {
    id: 'business-duo',
    name: 'BUSINESS DUO PACKAGE',
    displayName: 'Business Duo',
    subtitle: 'Two Businesses. One Shared Package.',
    highlight: '2 Business Pages Managed Under One Package',
    price: 'Rs. 48,000',
    originalPrice: 'Rs. 57,400',
    billingPeriod: 'Month',
    platforms: ['Facebook', 'Instagram', 'TikTok'],
    badge: 'SPECIAL DUO OFFER',
    theme: 'red',
    accent: '#ff6f61',
    shortDescription: 'Team up with a friend or another business owner and share one monthly content and management package.',
    features: [
      '16 Social Media Posts (Static)',
      '08 Short Videos/Reels (30–60 Seconds)',
      'Advanced Social Media Management',
      'Advanced Ad Campaign Management & Audience Targeting',
      'Caption Writing & Content Uploading',
      'FREE Marketing Consultancy',
      'FREE Special-Day Posts'
    ],
    allowanceNote: 'Share the content allowance between two businesses.',
    splitExample: 'Per business: 08 posts + 04 videos when split equally.',
    allocationNote: 'Content allocation between the two businesses is agreed before work begins.',
    scopeNote: 'Management covers two agreed business pages, one per business.',
    campaignNote: 'Advertising management covers both businesses, with campaign scope and budgets agreed before launch.',
    advertisingNote: 'Advertising budgets are charged separately for each business.',
    noteLabel: 'Customisation note',
    note: 'Need something different? Every package can be customised to suit your business.',
    active: true
  }
];
// PACKAGE CHAT DATA END

const PACKAGE_CHAT_SERVICE_POLICY = {
  title: 'Deadline Policy',
  paragraphs: [
    'To maintain the highest quality of service, all project briefs, files and requirements should be submitted at least seven days before the expected completion date.',
    'Urgent requests will be considered depending on the existing project schedule and available production time.'
  ],
  reasons: [
    { title: 'Superior Quality', text: 'No rushed work and better attention to detail.' },
    { title: 'Strategic Approach', text: 'Concept-driven content tailored to the brand.' },
    { title: 'Technical Excellence', text: 'Proper time for editing, rendering and professional finishing.' }
  ]
};

(function initializeZyntraPackageAssistant() {
  'use strict';

  if (window.__zyntraPackageAssistantInitialized) return;
  window.__zyntraPackageAssistantInitialized = true;

  const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
  const activePackages = PACKAGE_CHAT_DATA.filter(function (item) { return item.active === true; });
  const duoPackage = activePackages.find(function (item) { return item.id === 'business-duo'; });
  const duoPath = 'packages.html?package=business-duo#packages';
  const duoShareUrl = 'https://www.zyntrastudio.lk/' + duoPath;
  let duoEntry = null;
  let typingTimer = 0;
  let conversationVersion = 0;
  let hasStarted = false;
  let closeTimer = 0;

  function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (typeof text === 'string') element.textContent = text;
    return element;
  }

  function createSvgIcon(type) {
    const svg = document.createElementNS(SVG_NAMESPACE, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    const iconShapes = {
      packages: [
        ['path', { d: 'M5 7.5 12 4l7 3.5v9L12 20l-7-3.5z' }],
        ['path', { d: 'm5 7.5 7 3.5 7-3.5M12 11v9' }]
      ],
      restart: [
        ['path', { d: 'M20 11a8 8 0 1 0-2.35 5.65' }],
        ['path', { d: 'M20 5v6h-6' }]
      ],
      minimize: [['path', { d: 'M6 12h12' }]],
      close: [['path', { d: 'm7 7 10 10M17 7 7 17' }]],
      arrow: [['path', { d: 'M5 12h14M14 7l5 5-5 5' }]],
      check: [['path', { d: 'm5 12 4 4L19 6' }]],
      facebook: [['path', { d: 'M14 21v-8h3l.5-4H14V7c0-1 .4-2 2-2h2V2h-3c-3 0-5 2-5 5v2H7v4h3v8z', fill: 'currentColor', stroke: 'none' }]],
      instagram: [
        ['rect', { x: '3', y: '3', width: '18', height: '18', rx: '5' }],
        ['circle', { cx: '12', cy: '12', r: '4' }],
        ['circle', { cx: '17.5', cy: '6.5', r: '1', fill: 'currentColor', stroke: 'none' }]
      ],
      tiktok: [['path', { d: 'M14 2h3a5 5 0 0 0 5 5v3a8 8 0 0 1-5-1.75V16a6 6 0 1 1-6-6h1v3h-1a3 3 0 1 0 3 3z', fill: 'currentColor', stroke: 'none' }]],
      clock: [
        ['circle', { cx: '12', cy: '12', r: '8' }],
        ['path', { d: 'M12 8v4l3 2' }]
      ],
      whatsapp: [
        ['path', { d: 'M20 11.6a8 8 0 0 1-11.85 7L4 20l1.35-4A8 8 0 1 1 20 11.6Z' }],
        ['path', { d: 'M9 8.4c.3 2.6 2.3 4.7 4.9 5.2l1.1-1.1 2 .9' }]
      ]
    };
    (iconShapes[type] || iconShapes.packages).forEach(function (shapeData) {
      const shape = document.createElementNS(SVG_NAMESPACE, shapeData[0]);
      Object.keys(shapeData[1]).forEach(function (key) { shape.setAttribute(key, shapeData[1][key]); });
      svg.appendChild(shape);
    });
    return svg;
  }

  function createIconButton(className, label, iconType) {
    const button = createElement('button', className);
    button.type = 'button';
    button.setAttribute('aria-label', label);
    button.setAttribute('title', label);
    button.appendChild(createSvgIcon(iconType));
    return button;
  }

  const root = createElement('div', 'package-chat');
  root.id = 'package-chat';

  const trigger = createElement('button', 'package-chat__trigger');
  trigger.type = 'button';
  trigger.setAttribute('aria-controls', 'package-chat-panel');
  trigger.setAttribute('aria-expanded', 'false');
  trigger.setAttribute('aria-label', 'Open Zyntra Package Assistant');
  trigger.appendChild(createSvgIcon('packages'));
  trigger.appendChild(createElement('span', '', 'View Packages'));
  const launcherArrow = createElement('span', 'package-chat__launch-arrow', '↗');
  launcherArrow.setAttribute('aria-hidden', 'true');
  trigger.appendChild(launcherArrow);

  const panel = createElement('section', 'package-chat__panel');
  panel.id = 'package-chat-panel';
  panel.hidden = true;
  panel.tabIndex = -1;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'false');
  panel.setAttribute('aria-labelledby', 'package-chat-title');
  panel.setAttribute('aria-describedby', 'package-chat-subtitle');

  const header = createElement('header', 'package-chat__header');
  const identity = createElement('div', 'package-chat__identity');
  const identityIcon = createElement('span', 'package-chat__identity-icon');
  identityIcon.appendChild(createSvgIcon('packages'));
  const titleGroup = createElement('div', 'package-chat__title-group');
  const title = createElement('h2', '', 'Zyntra Package Assistant');
  title.id = 'package-chat-title';
  const subtitle = createElement('p', '', 'Find the right plan for your business');
  subtitle.id = 'package-chat-subtitle';
  titleGroup.append(title, subtitle);
  identity.append(identityIcon, titleGroup);

  const headerActions = createElement('div', 'package-chat__header-actions');
  const restartButton = createIconButton('package-chat__icon-button', 'Restart chat', 'restart');
  const minimizeButton = createIconButton('package-chat__icon-button', 'Minimise chat', 'minimize');
  const closeButton = createIconButton('package-chat__icon-button', 'Close chat', 'close');
  headerActions.append(restartButton, minimizeButton, closeButton);
  header.append(identity, headerActions);

  const messages = createElement('div', 'package-chat__messages');
  messages.id = 'package-chat-messages';
  messages.setAttribute('role', 'log');
  messages.setAttribute('aria-live', 'polite');
  messages.setAttribute('aria-relevant', 'additions text');
  messages.setAttribute('aria-label', 'Package assistant conversation');
  messages.tabIndex = -1;

  const footer = createElement('div', 'package-chat__footer');
  const statusDot = createElement('i');
  statusDot.setAttribute('aria-hidden', 'true');
  footer.append(statusDot, createElement('span', '', 'Guided package assistant — no AI'));

  panel.append(header, messages, footer);
  root.append(panel, trigger);
  document.body.appendChild(root);
  const syncAssistantVisibility = () => root.classList.toggle('assistant-tab-hidden', document.hidden);
  document.addEventListener('visibilitychange', syncAssistantVisibility);
  syncAssistantVisibility();

  function scrollMessagesToEnd() {
    window.requestAnimationFrame(function () { messages.scrollTop = messages.scrollHeight; });
  }

  function cancelPendingResponse() {
    conversationVersion += 1;
    window.clearTimeout(typingTimer);
  }

  function createAssistantMessage(extraClass) {
    return createElement('div', 'package-chat__message package-chat__message--assistant' + (extraClass ? ' ' + extraClass : ''));
  }

  function appendCustomerMessage(text) {
    const bubble = createElement('div', 'package-chat__message package-chat__message--customer');
    bubble.appendChild(createElement('p', '', text));
    messages.appendChild(bubble);
  }

  function createTypingIndicator() {
    const bubble = createAssistantMessage('package-chat__typing');
    bubble.setAttribute('aria-label', 'Zyntra Package Assistant is preparing package details');
    for (let index = 0; index < 3; index += 1) bubble.appendChild(createElement('i'));
    return bubble;
  }

  function createTextButton(label, className) {
    const button = createElement('button', className, label);
    button.type = 'button';
    return button;
  }

  function createPlatformRow(platforms) {
    const row = createElement('span', 'package-chat__platforms');
    platforms.forEach(function (platform, index) {
      if (index > 0) {
        const separator = createElement('span', '', '·');
        separator.setAttribute('aria-hidden', 'true');
        row.appendChild(separator);
      }
      const item = createElement('span', 'package-chat__platform');
      item.append(createSvgIcon(platform.toLowerCase()), document.createTextNode(platform));
      row.appendChild(item);
    });
    return row;
  }

  function renderPackageList() {
    cancelPendingResponse();
    hasStarted = true;
    messages.replaceChildren();

    const welcome = createAssistantMessage('package-chat__welcome');
    welcome.appendChild(createElement('p', 'package-chat__welcome-title', 'Welcome to Zyntra Studio!'));
    welcome.appendChild(createElement('p', '', 'Explore our monthly creative packages below. Select a package to view its complete details.'));
    messages.appendChild(welcome);

    const options = createElement('div', 'package-chat__options');
    activePackages.forEach(function (packageItem) {
      const option = createElement('button', 'package-chat__package-option');
      option.type = 'button';
      option.dataset.packageId = packageItem.id;
      option.style.setProperty('--assistant-row-delay', options.children.length * 65 + 'ms');
      option.style.setProperty('--package-chat-accent', packageItem.accent);
      const platformLabel = packageItem.platforms ? ', managed platforms: ' + packageItem.platforms.join(' and ') : '';
      const selectionName = packageItem.selectionName || packageItem.displayName;
      option.setAttribute('aria-label', 'View details for ' + selectionName + ', ' + packageItem.price + ' per ' + packageItem.billingPeriod + platformLabel);

      const optionTop = createElement('span', 'package-chat__option-top');
      optionTop.appendChild(createElement('strong', '', selectionName));
      optionTop.appendChild(createElement('em', '', packageItem.badge));
      const optionBottom = createElement('span', 'package-chat__option-bottom');
      const price = createElement('span', 'package-chat__option-price', packageItem.price);
      price.appendChild(createElement('small', '', ' / ' + packageItem.billingPeriod));
      const indicator = createElement('span', 'package-chat__option-indicator', 'View Details');
      indicator.appendChild(createSvgIcon('arrow'));
      optionBottom.append(price, indicator);
      option.append(optionTop, optionBottom);
      if (packageItem.offerLabel) option.classList.add('package-chat__limited-offer-option');
      if (packageItem.platforms) option.appendChild(createPlatformRow(packageItem.platforms));
      if (packageItem === duoPackage) {
        price.prepend(createDuoOriginalPrice('span'));
        option.classList.add('package-chat__duo-option');
        option.setAttribute('aria-label', 'View Business Duo details. Offer price ' + duoPackage.price + ' per month. Original price ' + duoPackage.originalPrice + ' per month' + platformLabel + '.');
      }
      options.appendChild(option);
    });
    messages.appendChild(options);

    const catalogueLink = createElement('a', 'package-chat__action package-chat__action--secondary', 'Browse All Packages');
    catalogueLink.href = 'packages.html';
    const builderLink = createElement('a', 'package-chat__action package-chat__action--secondary', 'Build Your Own Package');
    builderLink.href = 'build-your-package.html';
    messages.append(catalogueLink, builderLink);

    const policyButton = createTextButton('View Service Policy', 'package-chat__policy-link');
    policyButton.dataset.packageChatPolicy = 'true';
    policyButton.prepend(createSvgIcon('clock'));
    messages.appendChild(policyButton);
    messages.scrollTop = 0;
  }

  function createDetailMessage(packageItem) {
    const response = createAssistantMessage('package-chat__details');
    response.style.setProperty('--package-chat-accent', packageItem.accent);
    response.tabIndex = -1;

    const meta = createElement('div', 'package-chat__detail-meta');
    meta.appendChild(createElement('span', 'package-chat__detail-badge', packageItem.badge));
    meta.appendChild(createElement('span', 'package-chat__detail-id', packageItem.id));
    const heading = createElement('h3', '', packageItem.name);
    if (packageItem.id === 'starter' || packageItem.id === 'essential' || packageItem.id === 'growth' || packageItem === duoPackage) {
      heading.classList.add('package-chat__' + packageItem.id + '-heading');
      heading.prepend(createHighlightDot(packageItem.id));
    }
    if (packageItem === duoPackage) {
      response.classList.add('package-chat__duo-detail');
      response.append(
        heading,
        createElement('p', 'package-chat__duo-highlight', duoPackage.highlight),
        meta.firstElementChild,
        createElement('p', 'package-chat__duo-subtitle', duoPackage.subtitle),
        createDuoOriginalPrice('p')
      );
    } else if (packageItem.offerLabel) {
      response.classList.add('package-chat__limited-offer-detail');
      response.append(meta, createElement('span', 'package-chat__offer-label', packageItem.offerLabel), heading,
        createElement('p', 'package-chat__discount', packageItem.discount));
    } else {
      response.append(meta, heading);
    }

    if (packageItem.originalPrice && packageItem !== duoPackage) {
      const original = createElement('p', 'package-chat__original-price');
      original.append(createElement('span', 'sr-only', 'Original price: '),
        createElement('del', '', packageItem.originalPrice + ' / ' + packageItem.billingPeriod));
      response.appendChild(original);
    }
    const price = createElement('p', 'package-chat__detail-price', packageItem.price);
    price.appendChild(createElement('span', '', ' / ' + packageItem.billingPeriod));
    response.appendChild(price);
    if (packageItem.platforms) response.appendChild(createPlatformRow(packageItem.platforms));
    response.appendChild(createElement('p', 'package-chat__detail-description', packageItem.shortDescription));

    response.appendChild(createElement('h4', '', packageItem === duoPackage ? 'What’s included — shared totals' : 'What’s included'));
    const featureList = createElement('ul', 'package-chat__features');
    packageItem.features.forEach(function (feature) {
      const item = createElement('li');
      const icon = createElement('span');
      icon.appendChild(createSvgIcon('check'));
      item.append(icon, createElement('span', '', feature));
      featureList.appendChild(item);
    });
    response.appendChild(featureList);
    if (packageItem === duoPackage) {
      const allocation = createElement('div', 'package-chat__note package-chat__duo-allocation');
      allocation.append(
        createElement('strong', '', duoPackage.allowanceNote),
        createElement('p', '', duoPackage.splitExample),
        createElement('p', '', duoPackage.allocationNote)
      );
      response.append(
        allocation,
        createElement('p', 'package-chat__duo-scope', duoPackage.scopeNote),
        createElement('p', 'package-chat__duo-scope', duoPackage.campaignNote)
      );
    }
    if (packageItem.advertisingNote) {
      response.appendChild(createElement('p', 'package-chat__advertising-note', packageItem.advertisingNote));
    }

    const note = createElement('div', 'package-chat__note');
    note.append(createElement('strong', '', packageItem.noteLabel), createElement('p', '', packageItem.note));
    response.appendChild(note);

    const actions = createElement('div', 'package-chat__detail-actions');
    const whatsappButton = createTextButton('Get More Details on WhatsApp', 'package-chat__action package-chat__action--primary');
    whatsappButton.dataset.packageChatWhatsapp = packageItem.id;
    whatsappButton.prepend(createSvgIcon('whatsapp'));
    const otherPackagesButton = createTextButton('View Other Packages', 'package-chat__action package-chat__action--secondary');
    otherPackagesButton.dataset.packageChatList = 'true';
    const policyButton = createTextButton('View Service Policy', 'package-chat__policy-link');
    policyButton.dataset.packageChatPolicy = 'true';
    policyButton.prepend(createSvgIcon('clock'));
    actions.append(whatsappButton, otherPackagesButton, policyButton);
    if (packageItem === duoPackage) {
      const shareButton = createTextButton('', 'package-chat__action package-chat__action--secondary');
      shareButton.appendChild(createElement('span', '', 'Share Package'));
      shareButton.dataset.duoShareUrl = duoShareUrl;
      shareButton.dataset.duoShareTitle = duoPackage.displayName + ' Package';
      shareButton.dataset.offerShareText = [duoPackage.name, ...duoPackageSummary()].join('\n');
      actions.insertBefore(shareButton, otherPackagesButton);
    }
    response.appendChild(actions);
    return response;
  }

  function showPackageDetails(packageItem) {
    if (!packageItem) return;
    cancelPendingResponse();
    if (packageItem === duoPackage) {
      hasStarted = true;
      const detail = createDetailMessage(packageItem);
      messages.replaceChildren(detail);
      messages.scrollTop = 0;
      window.requestAnimationFrame(function () { detail.focus({ preventScroll: true }); });
      return;
    }
    const requestVersion = conversationVersion;
    messages.replaceChildren();
    appendCustomerMessage('Show me the ' + packageItem.displayName + ' package.');
    const typing = createTypingIndicator();
    messages.appendChild(typing);
    scrollMessagesToEnd();
    typingTimer = window.setTimeout(function () {
      if (requestVersion !== conversationVersion) return;
      typing.remove();
      messages.appendChild(createDetailMessage(packageItem));
      scrollMessagesToEnd();
    }, 550);
  }

  function createPolicyMessage() {
    const response = createAssistantMessage('package-chat__details package-chat__policy');
    response.tabIndex = -1;
    response.appendChild(createElement('span', 'package-chat__detail-badge', 'Service Policy'));
    response.appendChild(createElement('h3', '', PACKAGE_CHAT_SERVICE_POLICY.title));
    PACKAGE_CHAT_SERVICE_POLICY.paragraphs.forEach(function (paragraph) {
      response.appendChild(createElement('p', 'package-chat__detail-description', paragraph));
    });
    response.appendChild(createElement('h4', '', 'Why this policy exists'));
    const list = createElement('ul', 'package-chat__policy-reasons');
    PACKAGE_CHAT_SERVICE_POLICY.reasons.forEach(function (reason) {
      const item = createElement('li');
      item.append(createElement('strong', '', reason.title + ': '), document.createTextNode(reason.text));
      list.appendChild(item);
    });
    response.appendChild(list);
    const listButton = createTextButton('View Packages', 'package-chat__action package-chat__action--secondary');
    listButton.dataset.packageChatList = 'true';
    response.appendChild(listButton);
    return response;
  }

  function showServicePolicy() {
    cancelPendingResponse();
    const requestVersion = conversationVersion;
    messages.replaceChildren();
    appendCustomerMessage('View Service Policy');
    const typing = createTypingIndicator();
    messages.appendChild(typing);
    scrollMessagesToEnd();
    typingTimer = window.setTimeout(function () {
      if (requestVersion !== conversationVersion) return;
      typing.remove();
      messages.appendChild(createPolicyMessage());
      scrollMessagesToEnd();
    }, 500);
  }

  function createHighlightDot(packageId) {
    const dot = createElement('span', 'package-chat__' + packageId + '-dot');
    dot.setAttribute('aria-hidden', 'true');
    return dot;
  }

  function createDuoOriginalPrice(tag) {
    const original = createElement(tag, 'package-chat__duo-original');
    original.append(createElement('span', 'sr-only', 'Original price: '),
      createElement('del', '', duoPackage.originalPrice + ' / ' + duoPackage.billingPeriod));
    return original;
  }

  function duoPackageSummary() {
    return [
      duoPackage.subtitle,
      duoPackage.highlight,
      'Original price: ' + duoPackage.originalPrice + ' / ' + duoPackage.billingPeriod,
      'Offer price: ' + duoPackage.price + ' / ' + duoPackage.billingPeriod,
      'Managed platforms: ' + duoPackage.platforms.join(' · '),
      '',
      'Package includes — shared totals:',
      ...duoPackage.features.map(function (feature) { return '- ' + feature; }),
      '',
      duoPackage.allowanceNote,
      duoPackage.splitExample,
      duoPackage.allocationNote,
      duoPackage.scopeNote,
      duoPackage.campaignNote,
      duoPackage.advertisingNote
    ];
  }

  function managedPackageLines(packageItem) {
    const lines = [
      'Managed platforms: ' + packageItem.platforms.join(' · '),
      '',
      'Package includes:',
      ...packageItem.features.map(function (feature) { return '- ' + feature; }),
      '',
      packageItem.advertisingNote
    ];
    if (packageItem.originalPrice) {
      lines.unshift('Offer price: ' + packageItem.price + ' / ' + packageItem.billingPeriod,
        'Original price: ' + packageItem.originalPrice + ' / ' + packageItem.billingPeriod,
        packageItem.discount, '');
    }
    return lines;
  }

  function buildWhatsappUrl(packageItem) {
    const messageLines = [
      'Hello Zyntra Studio,',
      '',
      'I’m interested in the ' + (packageItem.enquiryName || packageItem.name) + ' — ' + (packageItem.enquiryPrice || packageItem.price) + ' / ' + packageItem.billingPeriod + '.',
    ];
    if (packageItem.id === 'starter-trial') {
      messageLines.push('', 'Package includes:');
      packageItem.features.forEach(function (feature) { messageLines.push('- ' + feature); });
      messageLines.push('', 'Available exclusively to new clients.', 'Maximum trial period: 1 month.');
    } else if (packageItem === duoPackage) {
      messageLines.push('', ...duoPackageSummary(), '', 'Please send me more information about sharing this package between our two businesses.');
    } else {
      if (packageItem.platforms) {
        messageLines.push('', ...managedPackageLines(packageItem));
      }
      messageLines.push('', 'I would like to get more information about this package and discuss how it can be customised for my business.');
    }
    messageLines.push('', 'Thank you.');
    const message = messageLines.join('\n');
    return buildCompanyWhatsAppUrl(message);
  }

  function openWhatsapp(packageItem) {
    window.open(buildWhatsappUrl(packageItem), '_blank', 'noopener');
  }

  function renderGrowthOffer() {
    const card = document.getElementById('offer-growth-package');
    if (!card) return;

    const growth = PACKAGE_CHAT_DATA.find(function (item) { return item.id === 'growth'; });
    const price = card.querySelector('.offer-price');
    const period = ' / ' + growth.billingPeriod;
    price.querySelector('strong').textContent = growth.price;
    price.querySelector('span').textContent = period.trim();
    price.after(createPlatformRow(growth.platforms));
    card.querySelector('h2').prepend(createHighlightDot(growth.id));

    const features = card.querySelector('.offer-features');
    features.replaceChildren();
    growth.features.forEach(function (feature) { features.appendChild(createElement('li', '', feature)); });
    card.querySelector('[data-growth-advertising-note]').textContent = growth.advertisingNote;

    const inquiry = card.querySelector('.offer-card__cta');
    inquiry.href = buildWhatsappUrl(growth);
    inquiry.setAttribute('aria-label', 'Get the ' + growth.price + ' Growth Package on WhatsApp');
    card.querySelector('[data-offer-share]').dataset.offerShareText = [
      'Zyntra Studio — Growth Package', growth.badge, '', growth.price + period, '',
      ...managedPackageLines(growth), '', 'Call / WhatsApp: 070 600 4033'
    ].join('\n');
  }

  function renderStarterPreview() {
    const card = document.querySelector('[data-starter-preview]');
    if (!card) return;

    const starter = PACKAGE_CHAT_DATA.find(function (item) { return item.id === 'starter'; });
    const heading = card.querySelector('h3');
    heading.textContent = starter.name;
    heading.prepend(createHighlightDot(starter.id));

    const price = card.querySelector('.price');
    price.textContent = starter.price;
    price.appendChild(createElement('span', '', ' / ' + starter.billingPeriod));
    price.after(createPlatformRow(starter.platforms));

    const features = card.querySelector('ul');
    starter.features.forEach(function (feature) {
      // The homepage preview uses this wording without changing the assistant's list.
      const label = feature === 'Month-Long Ads Management & Audience Targeting'
        ? 'Advanced Ad Campaign Management & Precision Audience Targeting'
        : feature;
      features.appendChild(createElement('li', '', label));
    });
    card.querySelector('.package-note').textContent = starter.advertisingNote;
  }

  function renderStarterLimitedOfferPreview() {
    const card = document.querySelector('[data-limited-offer-preview]');
    if (!card) return;

    const offer = PACKAGE_CHAT_DATA.find(function (item) { return item.id === 'starter-limited-offer'; });
    card.style.setProperty('--package-offer-accent', offer.accent);
    card.querySelector('[data-offer-badge]').textContent = offer.badge;
    card.querySelector('[data-offer-label]').textContent = offer.offerLabel;
    card.querySelector('h3').textContent = offer.name;
    card.querySelector('[data-offer-discount]').textContent = offer.discount;
    card.querySelector('[data-offer-original-price]').textContent = offer.originalPrice + ' / ' + offer.billingPeriod;
    card.querySelector('[data-offer-price]').textContent = offer.price;
    card.querySelector('[data-offer-period]').textContent = ' / ' + offer.billingPeriod;
    card.querySelector('.starter-limited-offer__pricing').after(createPlatformRow(offer.platforms));
    card.querySelector('[data-offer-description]').textContent = offer.shortDescription;

    const features = card.querySelector('ul');
    offer.features.forEach(function (feature) { features.appendChild(createElement('li', '', feature)); });
    card.querySelector('[data-offer-advertising-note]').textContent = offer.advertisingNote;
    card.querySelector('[data-offer-note-label]').textContent = offer.noteLabel;
    card.querySelector('[data-offer-note]').textContent = offer.note;
  }

  renderStarterPreview();
  renderStarterLimitedOfferPreview();
  renderGrowthOffer();
  if (document.body.dataset.page === 'packages' || document.body.dataset.page === 'offers') {
    window.ZyntraPackageCatalogue = { createPlatformRow, buildWhatsappUrl };
  }

  function openChat() {
    window.clearTimeout(closeTimer);
    if (!hasStarted) renderPackageList();
    panel.hidden = false;
    panel.inert = false;
    trigger.tabIndex = -1;
    trigger.setAttribute('aria-expanded', 'true');
    trigger.setAttribute('aria-label', 'Zyntra Package Assistant is open');
    panel.getBoundingClientRect();
    root.classList.add('is-open');
    window.requestAnimationFrame(function () {
      panel.focus({ preventScroll: true });
    });
  }

  function hideChat(resetConversation) {
    root.classList.remove('is-open');
    panel.inert = true;
    trigger.tabIndex = 0;
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-label', 'Open Zyntra Package Assistant');
    if (resetConversation) {
      cancelPendingResponse();
      hasStarted = false;
    }
    closeTimer = window.setTimeout(function () {
      panel.hidden = true;
      (duoEntry || trigger).focus({ preventScroll: true });
      duoEntry = null;
    }, window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.hasAttribute('data-still') ? 0 : 320);
  }

  trigger.addEventListener('click', openChat);
  minimizeButton.addEventListener('click', function () { hideChat(false); });
  closeButton.addEventListener('click', function () { hideChat(true); });
  restartButton.addEventListener('click', function () {
    renderPackageList();
    messages.focus({ preventScroll: true });
  });

  messages.addEventListener('click', function (event) {
    const packageButton = event.target.closest('[data-package-id]');
    if (packageButton) {
      const id = packageButton.dataset.packageId;
      showPackageDetails(isDuoReference(id) ? duoPackage : activePackages.find(function (item) { return item.id === id; }));
      return;
    }
    if (event.target.closest('[data-package-chat-list]')) {
      renderPackageList();
      return;
    }
    if (event.target.closest('[data-package-chat-policy]')) {
      showServicePolicy();
      return;
    }
    const whatsappButton = event.target.closest('[data-package-chat-whatsapp]');
    if (whatsappButton) {
      const packageItem = activePackages.find(function (item) { return item.id === whatsappButton.dataset.packageChatWhatsapp; });
      if (packageItem) openWhatsapp(packageItem);
    }
  });

  function isDuoReference(value) {
    if (!value) return false;
    const slug = value.toLowerCase().trim().replace(/\s+/g, '-');
    return /^(?:offer-)?(?:business-duo|unlimited-elite)(?:-package)?$/.test(slug);
  }

  function revealDuo(entry) {
    if (!duoPackage) return;
    duoEntry = entry;
    openChat();
    showPackageDetails(duoPackage);
  }

  function revealLinkedDuo() {
    if (['home', 'packages'].includes(document.body.dataset.page)) return;
    const params = new URLSearchParams(window.location.search);
    const hash = new URLSearchParams('ref=' + window.location.hash.slice(1)).get('ref');
    if ([params.get('package'), params.get('offer'), hash].some(isDuoReference)) revealDuo(null);
  }

  const duoPromo = document.querySelector('[data-duo-promo]');
  if (duoPromo && duoPackage) {
    const title = duoPromo.querySelector('h3');
    title.prepend(createHighlightDot(duoPackage.id));
    title.appendChild(document.createTextNode('NEW — ' + duoPackage.displayName + ' Package'));
    duoPromo.querySelector('[data-duo-subtitle]').textContent = duoPackage.subtitle;
    const promoPrice = duoPromo.querySelector('[data-duo-price]');
    promoPrice.textContent = duoPackage.price + ' / ' + duoPackage.billingPeriod;
    promoPrice.after(createPlatformRow(duoPackage.platforms));
    const promoLink = duoPromo.querySelector('a');
    promoLink.href = duoPath;
    promoLink.setAttribute('aria-controls', panel.id);
    promoLink.setAttribute('aria-haspopup', 'dialog');
    promoLink.addEventListener('click', function (event) {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      revealDuo(promoLink);
    });
    duoPromo.hidden = false;
  }
  window.addEventListener('hashchange', revealLinkedDuo);
  revealLinkedDuo();

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && root.classList.contains('is-open')) {
      event.preventDefault();
      hideChat(false);
    }
  });
}());
