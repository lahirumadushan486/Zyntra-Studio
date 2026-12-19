'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const delay = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

// Use the same local preview and Chrome debugging ports as the existing checks.
async function connect() {
  const version = await fetch('http://127.0.0.1:9223/json/version').then(response => response.json());
  const socket = new WebSocket(version.webSocketDebuggerUrl);
  const pending = new Map();
  let sequence = 0;
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  socket.addEventListener('message', event => {
    const message = JSON.parse(event.data);
    const request = pending.get(message.id);
    if (!request) return;
    pending.delete(message.id);
    if (message.error) request.reject(new Error(message.error.message));
    else request.resolve(message.result);
  });
  return {
    socket,
    send(method, params = {}, sessionId) {
      return new Promise((resolve, reject) => {
        const id = ++sequence;
        pending.set(id, { resolve, reject });
        socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
      });
    }
  };
}

async function createPage(cdp, width, theme, query = '', reduced = false, scripts = true) {
  const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
  const send = (method, params) => cdp.send(method, params, sessionId);
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height: 1000, deviceScaleFactor: 1, mobile: width <= 700 });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: reduced ? 'reduce' : 'no-preference' }] });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    localStorage.setItem('zyntra-theme', ${JSON.stringify(theme)});
    window.__offerErrors = [];
    window.addEventListener('error', event => window.__offerErrors.push(event.message));
    Object.defineProperty(navigator, 'share', { configurable: true, value: async data => { window.__offerShare = data; } });
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async text => { window.__offerCopied = text; } } });
    document.addEventListener('click', event => {
      const link = event.target.closest('.offer-card__cta, .offers-final-cta a');
      if (link) { event.preventDefault(); window.__offerSelection = link.href; }
    }, true);
  ` });
  if (!scripts) await send('Emulation.setScriptExecutionDisabled', { value: true });
  await send('Page.navigate', { url: 'http://127.0.0.1:4173/offers.html' + query });
  const evaluate = async expression => {
    const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result.value;
  };
  for (let attempt = 0; attempt < 150; attempt++) {
    const ready = await evaluate(`document.readyState !== 'loading' && !!document.querySelector('.offer-card--limited') ${scripts ? "&& !document.querySelector('#zyntra-page-loader') && !document.querySelector('.offers-navigation').hidden" : ''}`);
    if (ready) break;
    await delay(80);
  }
  await evaluate('document.fonts.ready.then(() => true)');
  await delay(1200);
  return { send, evaluate, close: () => cdp.send('Target.closeTarget', { targetId }) };
}

async function inspect(cdp, width, theme) {
  const page = await createPage(cdp, width, theme);
  try {
    const layout = await page.evaluate(`(() => {
      const cards = [...document.querySelectorAll('#offers .offer-card')];
      const rect = element => { const r = element.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, width: r.width, height: r.height, bottom: r.bottom }; };
      return {
        overflow: document.documentElement.scrollWidth > innerWidth,
        cards: cards.map(rect),
        actions: cards.map(card => rect(card.querySelector('.offer-card__actions'))),
        errors: window.__offerErrors,
        data: cards.map(card => {
          const record = PACKAGE_CHAT_DATA.find(item => item.id === card.dataset.packageId);
          return {
            price: card.querySelector('.offer-price strong').textContent,
            expectedPrice: record.price,
            features: [...card.querySelectorAll('.offer-features li')].map(item => item.textContent),
            expectedFeatures: record.features,
            href: card.querySelector('.offer-card__cta').href,
            expectedHref: card.dataset.packageId === 'starter-trial' ? null : ZyntraPackageCatalogue.buildWhatsappUrl(record),
            note: card.querySelector('.offer-note').textContent,
            text: card.textContent,
            borderAnimation: getComputedStyle(card, '::before').animationName,
            iconAnimation: getComputedStyle(card.querySelector('.offer-icon')).animationName
          };
        })
      };
    })()`);
    assert.equal(layout.overflow, false, `Page fits ${width}px ${theme}`);
    assert.deepEqual(layout.errors, [], 'No page script errors');
    assert.equal(layout.cards.length, 3);
    for (const card of layout.data) {
      assert.equal(card.price, card.expectedPrice);
      assert.deepEqual(card.features, card.expectedFeatures);
      if (card.expectedHref) assert.equal(card.href, card.expectedHref, 'Shared enquiry formatting');
      assert.match(card.href, /^https:\/\/wa.me\/94706004033\?text=/);
      assert.equal(card.borderAnimation, 'offers-border');
      assert.equal(card.iconAnimation, 'offers-float');
    }
    assert.match(layout.data[0].note, /new clients.*first one month/);
    assert.match(layout.data[1].text, /Rs\. 18,000 \/ Month.*27\.78% OFF/s);
    assert.match(layout.data[1].note, /Advertising budget is paid separately by the client\./);
    assert.match(layout.data[2].note, /Advertising budget is charged separately\./);
    if (width > 700) {
      assert.ok(layout.cards[2].right <= width);
      assert.ok(layout.cards.every(card => Math.abs(card.top - layout.cards[0].top) < 1), 'Three cards share one row');
      assert.ok(layout.cards.every(card => Math.abs(card.width - layout.cards[0].width) < 1), 'Equal widths');
      assert.ok(layout.cards.every(card => Math.abs(card.height - layout.cards[0].height) < 1), 'Equal heights');
      assert.ok(layout.actions.every(action => Math.abs(action.bottom - layout.actions[0].bottom) < 1), 'Actions align');
    } else {
      assert.ok(layout.cards[0].left >= 0 && layout.cards[0].right < width, 'Complete first mobile card');
      assert.ok(layout.cards[1].left < width, 'Preview of next offer');
      for (let index = 1; index < 3; index++) {
        await page.evaluate(`document.querySelector('[data-offers-next]').click()`);
        await delay(650);
        assert.equal(await page.evaluate(`document.querySelector('[data-offers-position]').textContent`), String(index + 1).padStart(2, '0'));
      }
      assert.equal(await page.evaluate(`document.querySelector('[data-offers-next]').disabled`), true);
      await page.evaluate(`document.querySelector('[data-offers-previous]').click()`);
      await delay(650);
      assert.equal(await page.evaluate(`document.querySelector('[data-offers-position]').textContent`), '02');
      await page.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
      await delay(150);
      await page.send('Emulation.setDeviceMetricsOverride', { width, height: 1000, deviceScaleFactor: 1, mobile: true });
      await delay(200);
      assert.equal(await page.evaluate(`document.querySelector('[data-offers-position]').textContent`), '02', 'Keep selected card after resize');
      const alignment = await page.evaluate(`(() => { const track = document.querySelector('.offers-grid'); const cards = track.children; return Math.abs(cards[1].getBoundingClientRect().left - track.getBoundingClientRect().left - 18); })()`);
      assert.ok(alignment < 2, 'Restored card aligns to scroll snap');
    }

    for (let index = 0; index < 3; index++) {
      const result = await page.evaluate(`(async () => {
        const card = document.querySelectorAll('#offers .offer-card')[${index}];
        card.querySelector('.offer-card__cta').click();
        card.querySelector('[data-offer-share]').click();
        await Promise.resolve();
        return { href: window.__offerSelection, share: window.__offerShare, slug: card.querySelector('[data-offer-share]').dataset.offerShare };
      })()`);
      assert.equal(result.href, layout.data[index].href);
      assert.equal(new URL(result.share.url).searchParams.get('offer'), result.slug);
      assert.ok(result.share.text.includes(layout.data[index].price), 'Share includes exact price');
      layout.data[index].features.forEach(feature => assert.ok(result.share.text.includes(feature), 'Share includes each feature'));
    }
    const fallback = await page.evaluate(`(async () => {
      Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
      document.querySelectorAll('[data-offer-share]')[1].click();
      await new Promise(resolve => setTimeout(resolve, 20));
      return { copied: window.__offerCopied, label: document.querySelectorAll('[data-offer-share]')[1].textContent };
    })()`);
    assert.match(fallback.copied, /offer=starter-limited-offer#offers/);
    assert.match(fallback.label, /Link Copied/);

    if ((width === 1440 || width === 390) && process.env.OFFERS_SCREENSHOTS) {
      await page.evaluate(`document.querySelector('[data-offers-previous]').click(); window.scrollTo(0, 0)`);
      await delay(700);
      const screenshot = await page.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
      const destination = path.join(process.env.OFFERS_SCREENSHOTS, 'offers-' + width + '-' + theme + '.png');
      fs.writeFileSync(destination, Buffer.from(screenshot.data, 'base64'));
    }
    console.log('PASS layout, data, selections, sharing and motion hooks', width, theme);
  } finally { await page.close(); }
}

(async () => {
  const cdp = await connect();
  try {
    for (const width of [1440, 1280, 1024, 820, 700, 390, 320]) {
      for (const theme of ['dark', 'light']) await inspect(cdp, width, theme);
    }
    const motion = await createPage(cdp, 1440, 'dark');
    try {
      await motion.evaluate(`document.querySelector('.offer-card').scrollIntoView({block: 'center'})`);
      await delay(300);
      assert.equal(await motion.evaluate(`getComputedStyle(document.querySelector('.offer-card'), '::before').animationPlayState`), 'running');
      await motion.evaluate(`document.querySelector('.cu-pause').click()`);
      assert.equal(await motion.evaluate(`getComputedStyle(document.querySelector('.offer-card'), '::before').animationPlayState`), 'paused');
      await motion.evaluate(`document.querySelector('.cu-pause').click(); window.scrollTo(0, document.body.scrollHeight)`);
      await delay(300);
      assert.equal(await motion.evaluate(`getComputedStyle(document.querySelector('.offer-card'), '::before').animationPlayState`), 'paused', 'Offscreen border is paused');
    } finally { await motion.close(); }

    const reduced = await createPage(cdp, 390, 'light', '?offer=starter-limited-offer#offers', true);
    try {
      assert.equal(await reduced.evaluate(`document.querySelector('[data-offers-position]').textContent`), '02', 'Shared link selects mobile card');
      assert.equal(await reduced.evaluate(`getComputedStyle(document.querySelector('.offer-card'), '::before').animationName`), 'none');
      assert.equal(await reduced.evaluate(`[...document.querySelectorAll('.offer-card')].every(card => getComputedStyle(card).opacity === '1')`), true);
    } finally { await reduced.close(); }

    const noScript = await createPage(cdp, 390, 'dark', '', false, false);
    try {
      assert.deepEqual(await noScript.evaluate(`[...document.querySelectorAll('.offer-price strong')].map(price => price.textContent)`), ['Rs. 8,000', 'Rs. 13,000', 'Rs. 42,000']);
      assert.equal(await noScript.evaluate(`[...document.querySelectorAll('.offer-card')].every(card => getComputedStyle(card).opacity === '1')`), true);
    } finally { await noScript.close(); }
    console.log('PASS pause control, offscreen pause, reduced motion, shared link and JavaScript-disabled content');
  } finally { cdp.socket.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
