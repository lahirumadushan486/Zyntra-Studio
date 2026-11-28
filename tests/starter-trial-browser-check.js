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

async function inspectPage(cdp, path, selector, mobile) {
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
  await send('Page.navigate', { url: `http://127.0.0.1:4173/${path}` });
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (await evaluate(`document.readyState === 'complete' && document.querySelector(${JSON.stringify(selector)}) !== null`)) break;
    await new Promise((resolve) => setTimeout(resolve, 40));
  }
  const state = await evaluate(`(() => {
    const target = document.querySelector(${JSON.stringify(selector)});
    const rect = target.getBoundingClientRect();
    return {
      text: target.innerText,
      viewport: innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      targetRight: rect.right,
      targetLeft: rect.left
    };
  })()`);
  await cdp.send('Target.closeTarget', { targetId: target.targetId });
  return state;
}

async function inspectAssistant(cdp) {
  const target = await cdp.send('Target.createTarget', { url: 'http://127.0.0.1:4173/index.html' });
  const attached = await cdp.send('Target.attachToTarget', { targetId: target.targetId, flatten: true });
  const session = attached.sessionId;
  const send = (method, params = {}) => cdp.send(method, params, session);
  await send('Runtime.enable');
  const evaluate = async (expression) => {
    const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result.value;
  };
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (await evaluate(`document.readyState === 'complete' && document.querySelector('.package-chat__trigger') !== null`)) break;
    await new Promise((resolve) => setTimeout(resolve, 40));
  }
  await evaluate(`document.querySelector('.package-chat__trigger').click(); document.querySelector('.package-chat__package-option[data-package-id="starter-trial"]').click()`);
  await new Promise((resolve) => setTimeout(resolve, 650));
  const text = await evaluate(`document.querySelector('.package-chat__details').innerText`);
  await cdp.send('Target.closeTarget', { targetId: target.targetId });
  return text;
}

(async () => {
  const cdp = await connectCdp();
  for (const mobile of [false, true]) {
    const landing = await inspectPage(cdp, 'index.html?package=starter-trial#packages', '[data-package-id="starter-trial"]', mobile);
    const offer = await inspectPage(cdp, 'offers.html?offer=starter-trial#offers', '#offer-starter-trial', mobile);
    for (const state of [landing, offer]) {
      assert.ok(state.scrollWidth <= state.viewport, `No horizontal overflow at ${state.viewport}px`);
      assert.ok(state.targetLeft >= 0 && state.targetRight <= state.viewport, `Starter card fits at ${state.viewport}px`);
      assert.match(state.text, /02 Basic Edited Videos — Up to 30 Seconds Each/);
      assert.doesNotMatch(state.text, /Captions and hashtags|Monthly Content Plan|Monthly content planning/i);
    }
  }
  const assistantText = await inspectAssistant(cdp);
  assert.match(assistantText, /02 Basic Edited Videos — Up to 30 Seconds Each/);
  assert.doesNotMatch(assistantText, /Captions and hashtags|Monthly Content Plan/i);
  cdp.socket.close();
  console.log('Starter Trial desktop, mobile and assistant browser checks: PASS');
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
