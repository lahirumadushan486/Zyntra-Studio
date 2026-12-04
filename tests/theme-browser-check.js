'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');

async function connectCdp() {
  const version = await fetch('http://127.0.0.1:9223/json/version').then((response) => response.json());
  const socket = new WebSocket(version.webSocketDebuggerUrl);
  const pending = new Map();
  const errors = [];
  let id = 0;
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (!message.id) {
      if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.text || 'Runtime exception');
      if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') {
        const entry = message.params.entry;
        errors.push(`${entry.text}${entry.url ? ` (${entry.url})` : ''}`);
      }
      return;
    }
    const request = pending.get(message.id);
    if (!request) return;
    pending.delete(message.id);
    if (message.error) request.reject(new Error(message.error.message));
    else request.resolve(message.result);
  });
  return {
    socket,
    errors,
    send(method, params = {}, sessionId) {
      return new Promise((resolve, reject) => {
        const requestId = ++id;
        pending.set(requestId, { resolve, reject });
        socket.send(JSON.stringify({ id: requestId, method, params, ...(sessionId ? { sessionId } : {}) }));
      });
    }
  };
}

async function createPage(cdp, metrics, setupScript) {
  const target = await cdp.send('Target.createTarget', { url: 'about:blank' });
  const attached = await cdp.send('Target.attachToTarget', { targetId: target.targetId, flatten: true });
  const session = attached.sessionId;
  const send = (method, params = {}) => cdp.send(method, params, session);
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Emulation.setDeviceMetricsOverride', metrics);
  if (setupScript) await send('Page.addScriptToEvaluateOnNewDocument', { source: setupScript });
  const evaluate = async (expression) => {
    const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result.value;
  };
  const waitFor = async (expression) => {
    for (let attempt = 0; attempt < 120; attempt += 1) {
      if (await evaluate(expression)) return;
      await new Promise((resolve) => setTimeout(resolve, 40));
    }
    throw new Error(`Timed out waiting for ${expression}`);
  };
  const navigate = async (path) => {
    await send('Page.navigate', { url: `http://127.0.0.1:4173/${path}` });
    await waitFor(`document.readyState === 'complete'`);
  };
  return { targetId: target.targetId, send, evaluate, waitFor, navigate };
}

async function capture(page, file) {
  const result = await page.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  fs.writeFileSync(file, Buffer.from(result.data, 'base64'));
}

async function run() {
  const cdp = await connectCdp();
  const desktop = await createPage(cdp, { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  await desktop.navigate('index.html#build-your-package');
  await desktop.waitFor(`document.querySelector('[data-theme-toggle]') && document.querySelector('#custom-post-count') && document.querySelector('.package-chat__trigger')`);
  await desktop.evaluate(`localStorage.removeItem('zyntra-theme'); location.reload()`);
  await desktop.waitFor(`document.readyState === 'complete' && document.querySelector('[data-theme-toggle]')`);

  const initial = await desktop.evaluate(`(() => {
    const toggle = document.querySelector('[data-theme-toggle]');
    const rect = toggle.getBoundingClientRect();
    return {
      theme: document.documentElement.dataset.theme,
      count: document.querySelectorAll('[data-theme-toggle]').length,
      role: toggle.getAttribute('role'),
      checked: toggle.getAttribute('aria-checked'),
      type: toggle.type,
      label: toggle.getAttribute('aria-label'),
      touchTarget: Math.min(rect.width, rect.height),
      overflow: document.documentElement.scrollWidth <= innerWidth,
      bodyBackground: getComputedStyle(document.body).backgroundImage
    };
  })()`);
  assert.equal(initial.theme, 'dark');
  assert.equal(initial.count, 1);
  assert.equal(initial.role, 'switch');
  assert.equal(initial.checked, 'false');
  assert.equal(initial.type, 'button');
  assert.match(initial.label, /light theme/i);
  assert.ok(initial.touchTarget >= 40);
  assert.equal(initial.overflow, true);

  const preserved = await desktop.evaluate(`(() => {
    const input = document.querySelector('#custom-post-count');
    input.value = '7';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('#custom-package-form').requestSubmit();
    document.querySelector('.package-chat__trigger').click();
    window.scrollTo(0, 900);
    const builderBefore = JSON.parse(sessionStorage.getItem('zyntra.customPackageBuilder.v1'));
    const before = {
      value: input.value,
      chatOpen: document.querySelector('.package-chat').classList.contains('is-open'),
      scroll: scrollY,
      quotationReference: builderBefore.quotationReference,
      quotationVisible: !document.querySelector('#custom-package-result').hidden
    };
    document.querySelector('[data-theme-toggle]').click();
    const builderAfter = JSON.parse(sessionStorage.getItem('zyntra.customPackageBuilder.v1'));
    return {
      before,
      after: {
        value: input.value,
        chatOpen: document.querySelector('.package-chat').classList.contains('is-open'),
        scroll: scrollY,
        quotationReference: builderAfter.quotationReference,
        quotationVisible: !document.querySelector('#custom-package-result').hidden
      },
      theme: document.documentElement.dataset.theme,
      stored: localStorage.getItem('zyntra-theme'),
      checked: document.querySelector('[data-theme-toggle]').getAttribute('aria-checked'),
      bodyBackground: getComputedStyle(document.body).backgroundImage,
      cardBackground: getComputedStyle(document.querySelector('.custom-package-builder__panel')).backgroundColor
    };
  })()`);
  assert.deepEqual(preserved.after, preserved.before);
  assert.equal(preserved.theme, 'light');
  assert.equal(preserved.stored, 'light');
  assert.equal(preserved.checked, 'true');
  assert.notEqual(preserved.bodyBackground, initial.bodyBackground);
  await desktop.waitFor(`!document.querySelector('#zyntra-page-loader')`);
  await capture(desktop, '.codex-theme-desktop.png');

  await desktop.send('Page.reload', { ignoreCache: true });
  await desktop.waitFor(`document.readyState === 'complete' && document.querySelector('[data-theme-toggle]')`);
  assert.equal(await desktop.evaluate(`document.documentElement.dataset.theme`), 'light');
  assert.equal(await desktop.evaluate(`document.querySelectorAll('[data-theme-toggle]').length`), 1);
  assert.equal(await desktop.evaluate(`document.querySelector('#custom-post-count').value`), '7');

  await desktop.navigate('offers.html');
  await desktop.waitFor(`document.querySelector('[data-theme-toggle]')`);
  assert.equal(await desktop.evaluate(`document.documentElement.dataset.theme`), 'light');
  assert.equal(await desktop.evaluate(`document.querySelectorAll('[data-theme-toggle]').length`), 1);

  for (const path of ['portal-access.html', 'client-login.html', 'admin-login.html', 'client-register.html', 'client-portal.html', 'admin-dashboard.html', 'client/reset-password/']) {
    await desktop.navigate(path);
    await desktop.waitFor(`document.querySelector('[data-theme-toggle]')`);
    const pageState = await desktop.evaluate(`({ theme: document.documentElement.dataset.theme, count: document.querySelectorAll('[data-theme-toggle]').length, overflow: document.documentElement.scrollWidth <= innerWidth })`);
    assert.deepEqual(pageState, { theme: 'light', count: 1, overflow: true }, path);
  }

  await desktop.navigate('quotation.html');
  const quotation = await desktop.evaluate(`({ toggle: document.querySelectorAll('[data-theme-toggle]').length, theme: document.documentElement.hasAttribute('data-theme'), themeCss: Array.from(document.styleSheets).some(sheet => /theme\\.css/.test(sheet.href || '')), scheme: getComputedStyle(document.documentElement).colorScheme })`);
  assert.equal(quotation.toggle, 0);
  assert.equal(quotation.theme, false);
  assert.equal(quotation.themeCss, false);
  assert.equal(quotation.scheme, 'light');

  const mobile = await createPage(cdp, { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await mobile.navigate('index.html');
  await mobile.waitFor(`document.querySelector('[data-theme-toggle]')`);
  const mobileState = await mobile.evaluate(`(() => {
    const toggle = document.querySelector('[data-theme-toggle]').getBoundingClientRect();
    const menu = document.querySelector('.hamburger').getBoundingClientRect();
    return {
      overflow: document.documentElement.scrollWidth <= innerWidth,
      toggleVisible: toggle.width >= 40 && toggle.right <= innerWidth && toggle.left >= 0,
      separate: toggle.right <= menu.left || menu.right <= toggle.left,
      navClosed: !document.querySelector('.main-nav').classList.contains('is-open'),
      count: document.querySelectorAll('[data-theme-toggle]').length
    };
  })()`);
  assert.deepEqual(mobileState, { overflow: true, toggleVisible: true, separate: true, navClosed: true, count: 1 });
  await mobile.waitFor(`!document.querySelector('#zyntra-page-loader')`);
  await capture(mobile, '.codex-theme-mobile.png');

  await mobile.navigate('client-portal.html');
  await mobile.waitFor(`document.querySelector('[data-theme-toggle]')`);
  const portalMobile = await mobile.evaluate(`(() => { const r = document.querySelector('[data-theme-toggle]').getBoundingClientRect(); return { overflow: document.documentElement.scrollWidth <= innerWidth, visible: r.width >= 40 && r.right <= innerWidth }; })()`);
  assert.deepEqual(portalMobile, { overflow: true, visible: true });

  const disabled = await createPage(cdp, { width: 1200, height: 800, deviceScaleFactor: 1, mobile: false }, `window.ZyntraThemeConfig = { enabled: false };`);
  await disabled.navigate('index.html');
  const disabledState = await disabled.evaluate(`({ theme: document.documentElement.hasAttribute('data-theme'), toggle: document.querySelectorAll('[data-theme-toggle]').length })`);
  assert.deepEqual(disabledState, { theme: false, toggle: 0 });

  const blockedStorage = await createPage(cdp, { width: 1200, height: 800, deviceScaleFactor: 1, mobile: false }, `
    Storage.prototype.getItem = function () { throw new DOMException('Storage blocked', 'SecurityError'); };
    Storage.prototype.setItem = function () { throw new DOMException('Storage blocked', 'SecurityError'); };
  `);
  await blockedStorage.navigate('offers.html');
  await blockedStorage.waitFor(`document.querySelector('[data-theme-toggle]')`);
  const blockedInitial = await blockedStorage.evaluate(`document.documentElement.dataset.theme`);
  await blockedStorage.evaluate(`document.querySelector('[data-theme-toggle]').click()`);
  const blockedAfter = await blockedStorage.evaluate(`document.documentElement.dataset.theme`);
  assert.deepEqual({ blockedInitial, blockedAfter }, { blockedInitial: 'dark', blockedAfter: 'light' });

  const reduced = await createPage(cdp, { width: 1200, height: 800, deviceScaleFactor: 1, mobile: false });
  await reduced.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await reduced.navigate('index.html');
  await reduced.waitFor(`document.querySelector('[data-theme-toggle]')`);
  const reducedState = await reduced.evaluate(`({ reduced: matchMedia('(prefers-reduced-motion: reduce)').matches, transition: getComputedStyle(document.querySelector('[data-theme-toggle]')).transitionDuration })`);
  assert.equal(reducedState.reduced, true);
  assert.ok(reducedState.transition.split(',').every((value) => Number.parseFloat(value) <= .001));

  const meaningfulErrors = cdp.errors.filter((error) => !error.includes('/favicon.ico'));
  assert.deepEqual(meaningfulErrors, [], `Console errors: ${meaningfulErrors.join('; ')}`);
  for (const page of [desktop, mobile, disabled, blockedStorage, reduced]) await cdp.send('Target.closeTarget', { targetId: page.targetId });
  cdp.socket.close();
  console.log('Theme default, persistence, state, accessibility, responsive, portal, disable and document-isolation checks: PASS');
}

run().catch((error) => {
  console.error(error.stack || error);
  process.exitCode = 1;
});
