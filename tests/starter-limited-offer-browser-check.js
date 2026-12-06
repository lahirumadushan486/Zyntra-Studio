'use strict';

const assert = require('node:assert/strict');

async function connectCdp() {
  const version = await fetch('http://127.0.0.1:9223/json/version').then((response) => response.json());
  const socket = new WebSocket(version.webSocketDebuggerUrl);
  const pending = new Map();
  let id = 0;
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (!message.id || !pending.has(message.id)) return;
    const request = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) request.reject(new Error(message.error.message));
    else request.resolve(message.result);
  });
  return {
    socket,
    send(method, params = {}, sessionId) {
      return new Promise((resolve, reject) => {
        const requestId = ++id;
        pending.set(requestId, { resolve, reject });
        socket.send(JSON.stringify({ id: requestId, method, params, ...(sessionId ? { sessionId } : {}) }));
      });
    }
  };
}

async function inspect(cdp, mobile, theme) {
  const target = await cdp.send('Target.createTarget', { url: 'about:blank' });
  const attached = await cdp.send('Target.attachToTarget', { targetId: target.targetId, flatten: true });
  const session = attached.sessionId;
  const send = (method, params = {}) => cdp.send(method, params, session);
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', mobile
    ? { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }
    : { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  const evaluate = async (expression) => {
    const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result.value;
  };
  await send('Page.navigate', { url: 'http://127.0.0.1:4173/index.html?package=starter-limited-offer#packages' });
  for (let attempt = 0; attempt < 120; attempt += 1) {
    if (await evaluate(`document.readyState === 'complete' && document.querySelector('[data-limited-offer-preview] [data-offer-price]').textContent.trim() !== ''`)) break;
    await new Promise((resolve) => setTimeout(resolve, 40));
  }
  await evaluate(`document.documentElement.dataset.theme = ${JSON.stringify(theme)}`);
  const card = await evaluate(`(() => {
    const target = document.querySelector('[data-limited-offer-preview]');
    const rect = target.getBoundingClientRect();
    const labels = Array.from(target.querySelectorAll('.package-chat__platform'), (item) => item.textContent.trim());
    window.__openedWhatsapp = '';
    window.open = (url) => { window.__openedWhatsapp = url; };
    target.querySelector('.pkg-whatsapp').click();
    return {
      text: target.innerText,
      labels,
      platformIcons: target.querySelectorAll('.package-chat__platform svg').length,
      originalTag: target.querySelector('[data-offer-original-price]').tagName,
      viewport: innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      left: rect.left,
      right: rect.right,
      borderColor: getComputedStyle(target).borderColor,
      whatsapp: decodeURIComponent(window.__openedWhatsapp)
    };
  })()`);

  const assistantList = await evaluate(`(() => {
    document.querySelector('.package-chat__trigger').click();
    const messages = document.querySelector('.package-chat__messages');
    return {
      ids: Array.from(document.querySelectorAll('.package-chat__package-option'), (item) => item.dataset.packageId),
      overflowY: getComputedStyle(messages).overflowY,
      canScroll: messages.scrollHeight >= messages.clientHeight
    };
  })()`);
  await evaluate(`document.querySelector('.package-chat__package-option[data-package-id="starter-limited-offer"]').click()`);
  await new Promise((resolve) => setTimeout(resolve, 650));
  const assistant = await evaluate(`(() => {
    const detail = document.querySelector('.package-chat__details');
    window.__openedAssistantWhatsapp = '';
    window.open = (url) => { window.__openedAssistantWhatsapp = url; };
    detail.querySelector('[data-package-chat-whatsapp]').click();
    return { text: detail.innerText, whatsapp: decodeURIComponent(window.__openedAssistantWhatsapp) };
  })()`);
  await cdp.send('Target.closeTarget', { targetId: target.targetId });
  return { card, assistant, assistantList };
}

(async () => {
  const cdp = await connectCdp();
  for (const mobile of [false, true]) {
    for (const theme of ['dark', 'light']) {
      const state = await inspect(cdp, mobile, theme);
      assert.ok(state.card.scrollWidth <= state.card.viewport, `No horizontal overflow at ${state.card.viewport}px in ${theme} mode`);
      assert.ok(state.card.left >= 0 && state.card.right <= state.card.viewport, `Offer card fits at ${state.card.viewport}px in ${theme} mode`);
      assert.match(state.card.text, /NEW[\s\S]*LIMITED TIME OFFER[\s\S]*STARTER PACKAGE[\s\S]*27\.78% OFF/);
      assert.match(state.card.text, /Rs\. 18,000 \/ Month[\s\S]*Rs\. 13,000[\s\S]*Facebook[\s\S]*Instagram/);
      assert.equal(state.card.originalTag, 'DEL');
      assert.deepEqual(state.card.labels, ['Facebook', 'Instagram']);
      assert.equal(state.card.platformIcons, 2);
      assert.match(state.card.whatsapp, /wa\.me\/94706004033\?text=/);
      assert.match(state.card.whatsapp, /Starter Limited Offer — Rs\.13,000 \/ Month/);
      const trialIndex = state.assistantList.ids.indexOf('starter-trial');
      const offerIndex = state.assistantList.ids.indexOf('starter-limited-offer');
      const starterIndex = state.assistantList.ids.indexOf('starter');
      assert.ok(trialIndex >= 0 && offerIndex === trialIndex + 1 && starterIndex === offerIndex + 1);
      assert.equal(state.assistantList.overflowY, 'auto');
      assert.equal(state.assistantList.canScroll, true);
      assert.match(state.assistant.text, /NEW[\s\S]*LIMITED TIME OFFER[\s\S]*27\.78% OFF[\s\S]*Rs\. 18,000 \/ Month[\s\S]*Rs\. 13,000 \/ Month/);
      assert.match(state.assistant.whatsapp, /Starter Limited Offer — Rs\.13,000 \/ Month/);
      assert.match(state.assistant.whatsapp, /Advertising budget is paid separately by the client/);
    }
  }
  cdp.socket.close();
  console.log('Starter Limited Offer desktop, mobile, theme, assistant and WhatsApp checks: PASS');
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
