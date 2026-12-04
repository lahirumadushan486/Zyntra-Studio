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
  function send(method, params = {}, sessionId) {
    return new Promise((resolve, reject) => {
      const requestId = ++id;
      pending.set(requestId, { resolve, reject });
      socket.send(JSON.stringify({ id: requestId, method, params, ...(sessionId ? { sessionId } : {}) }));
    });
  }
  return { socket, send };
}

async function run() {
  const cdp = await connectCdp();
  const target = await cdp.send('Target.createTarget', { url: 'about:blank' });
  const attached = await cdp.send('Target.attachToTarget', { targetId: target.targetId, flatten: true });
  const session = attached.sessionId;
  const send = (method, params = {}) => cdp.send(method, params, session);
  await send('Page.enable');
  await send('Runtime.enable');

  async function evaluate(expression) {
    const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result.value;
  }
  async function navigate(url) {
    await send('Page.navigate', { url });
    for (let attempt = 0; attempt < 100; attempt += 1) {
      if (await evaluate('document.readyState === "complete"')) return;
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    throw new Error('Timed out loading ' + url);
  }
  async function printPageCount() {
    const result = await send('Page.printToPDF', {
      printBackground: true,
      preferCSSPageSize: true,
      displayHeaderFooter: false
    });
    const source = Buffer.from(result.data, 'base64').toString('latin1');
    const counts = Array.from(source.matchAll(/\/Count\s+(\d+)/g), (match) => Number(match[1]));
    return counts.length ? Math.max(...counts) : 0;
  }

  await navigate('http://127.0.0.1:4173/index.html#build-your-package');
  const initial = await evaluate(`(() => ({
    instruction: document.querySelector('#custom-package-total').textContent,
    resultHidden: document.querySelector('#custom-package-result').hidden,
    quotationHidden: document.querySelector('#custom-package-download').hidden,
    quotationDisabled: document.querySelector('#custom-package-download').disabled
  }))()`);
  assert.match(initial.instruction, /shown after you create/);
  assert.equal(initial.resultHidden, true);
  assert.equal(initial.quotationHidden, true);
  assert.equal(initial.quotationDisabled, true);

  await evaluate(`(() => {
    const input = document.querySelector('#custom-post-count');
    input.value = '20'; input.dispatchEvent(new Event('input', { bubbles: true }));
  })()`);
  assert.match(await evaluate(`document.querySelector('#custom-package-total').textContent`), /shown after you create/);
  await evaluate(`document.querySelector('#custom-package-form').requestSubmit()`);
  const firstGenerated = await evaluate(`(() => {
    const builder = JSON.parse(sessionStorage.getItem('zyntra.customPackageBuilder.v1'));
    const snapshot = JSON.parse(localStorage.getItem('zyntra.customPackageQuotation.v2.' + builder.quotationReference));
    return { total: snapshot.totals.final, reference: snapshot.reference, issue: snapshot.issueDate, expiry: snapshot.expiryDate,
      card: document.querySelector('#custom-card-total').textContent, actionDisabled: document.querySelector('#custom-package-download').disabled };
  })()`);
  assert.equal(firstGenerated.total, 18000);
  assert.equal(firstGenerated.card, 'Rs. 18,000');
  assert.equal(firstGenerated.actionDisabled, false);

  await evaluate(`(() => { const input = document.querySelector('#custom-post-count'); input.value='21'; input.dispatchEvent(new Event('input',{bubbles:true})); })()`);
  const dirty = await evaluate(`(() => ({
    notice: document.querySelector('#custom-package-total').textContent,
    resultHidden: document.querySelector('#custom-package-result').hidden,
    disabled: document.querySelector('#custom-package-download').disabled,
    storedTotal: (() => { const b=JSON.parse(sessionStorage.getItem('zyntra.customPackageBuilder.v1')); return JSON.parse(localStorage.getItem('zyntra.customPackageQuotation.v2.'+b.quotationReference)).totals.final; })()
  }))()`);
  assert.match(dirty.notice, /selections have changed/);
  assert.equal(dirty.resultHidden, true);
  assert.equal(dirty.disabled, true);
  assert.equal(dirty.storedTotal, 18000);

  await evaluate(`(() => { const input=document.querySelector('#custom-post-count'); input.value='20'; input.dispatchEvent(new Event('input',{bubbles:true})); document.querySelector('#custom-package-form').requestSubmit(); })()`);
  const regeneratedReference = await evaluate(`JSON.parse(sessionStorage.getItem('zyntra.customPackageBuilder.v1')).quotationReference`);
  assert.notEqual(regeneratedReference, firstGenerated.reference);

  await evaluate(`document.querySelector('#custom-package-download').click()`);
  for (let attempt = 0; attempt < 100 && !(await evaluate(`location.pathname.endsWith('/quotation.html') && document.querySelector('#quotation-document') && !document.querySelector('#quotation-document').hidden`)); attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  const postsOnly = await evaluate(`(() => ({
    title: document.title,
    rows: document.querySelectorAll('#quotation-services tr').length,
    total: document.querySelector('#quotation-total').textContent,
    includedHidden: document.querySelector('#quotation-included-section').hidden,
    adNotice: document.querySelector('#quotation-advertising-notice').textContent,
    reference: document.querySelector('#quotation-reference').textContent,
    amountCount: (document.body.innerText.match(/Rs\\. \\d/g) || []).length
  }))()`);
  assert.equal(postsOnly.rows, 1);
  assert.equal(postsOnly.total, 'Rs. 18,000');
  assert.equal(postsOnly.includedHidden, true);
  assert.match(postsOnly.adNotice, /ad boosting management are not included/);
  assert.equal(postsOnly.reference, regeneratedReference);
  assert.equal(postsOnly.amountCount, 1);
  assert.equal(await printPageCount(), 1, 'A short quotation should print on one A4 page');

  await send('Page.reload', { ignoreCache: true });
  for (let attempt = 0; attempt < 100 && !(await evaluate(`document.readyState === 'complete'`)); attempt += 1) await new Promise((resolve) => setTimeout(resolve, 50));
  assert.equal(await evaluate(`document.querySelector('#quotation-reference').textContent`), regeneratedReference);

  await navigate('http://127.0.0.1:4173/index.html#build-your-package');
  const restored = await evaluate(`(() => ({ value: document.querySelector('#custom-post-count').value, card: document.querySelector('#custom-card-total').textContent, hidden: document.querySelector('#custom-package-result').hidden }))()`);
  assert.deepEqual(restored, { value: '20', card: 'Rs. 18,000', hidden: false });

  await evaluate(`(() => {
    const posts=document.querySelector('#custom-post-count'); posts.value='1'; posts.dispatchEvent(new Event('input',{bubbles:true}));
    const management=document.querySelector('#custom-management-enabled'); management.checked=true; management.dispatchEvent(new Event('change',{bubbles:true}));
    const facebook=document.querySelector('input[name="custom-platform"][value="Facebook"]'); facebook.checked=true; facebook.dispatchEvent(new Event('change',{bubbles:true}));
    document.querySelector('#custom-package-form').requestSubmit();
    document.querySelector('#custom-package-download').click();
  })()`);
  for (let attempt = 0; attempt < 100 && !(await evaluate(`location.pathname.endsWith('/quotation.html') && document.querySelector('#quotation-document') && !document.querySelector('#quotation-document').hidden`)); attempt += 1) await new Promise((resolve) => setTimeout(resolve, 50));
  const managementQuote = await evaluate(`(() => ({ included: document.querySelector('#quotation-included').innerText, notice: document.querySelector('#quotation-advertising-notice').textContent, label: document.querySelector('#quotation-total-label').textContent }))()`);
  assert.match(managementQuote.included, /Content scheduling/);
  assert.match(managementQuote.included, /Page maintenance/);
  assert.match(managementQuote.included, /Uploading/);
  assert.doesNotMatch(managementQuote.included, /Ad boosting support/);
  assert.match(managementQuote.notice, /ad boosting management are not included/);
  assert.equal(managementQuote.label, 'MONTHLY PACKAGE TOTAL');

  await navigate('http://127.0.0.1:4173/index.html#build-your-package');
  await evaluate(`(() => {
    ['custom-post-count','custom-video-25-count','custom-video-50-count','custom-story-count','custom-ai-video-45-count','custom-ai-video-90-count'].forEach(id => { const input=document.getElementById(id); input.value='0'; input.dispatchEvent(new Event('input',{bubbles:true})); });
    const management=document.querySelector('#custom-management-enabled'); management.checked=false; management.dispatchEvent(new Event('change',{bubbles:true}));
    const youtube=document.querySelector('#custom-youtube-enabled'); youtube.checked=true; youtube.dispatchEvent(new Event('change',{bubbles:true}));
    const basic=document.querySelector('input[name="custom-youtube-editing-type"][value="basic"]'); basic.checked=true; basic.dispatchEvent(new Event('change',{bubbles:true}));
    document.querySelector('#custom-package-form').requestSubmit(); document.querySelector('#custom-package-download').click();
  })()`);
  for (let attempt = 0; attempt < 100 && !(await evaluate(`location.pathname.endsWith('/quotation.html') && document.querySelector('#quotation-document') && !document.querySelector('#quotation-document').hidden`)); attempt += 1) await new Promise((resolve) => setTimeout(resolve, 50));
  const quoteOnly = await evaluate(`(() => ({ total: document.querySelector('#quotation-total').textContent, amounts: (document.body.innerText.match(/Rs\\./g)||[]).length, quoteNotice: document.querySelector('#quotation-quote-only-notice').hidden }))()`);
  assert.equal(quoteOnly.total, 'Custom quote required');
  assert.equal(quoteOnly.amounts, 0);
  assert.equal(quoteOnly.quoteNotice, false);

  await navigate('http://127.0.0.1:4173/index.html#build-your-package');
  await evaluate(`(() => {
    ['custom-post-count','custom-video-25-count','custom-video-50-count','custom-story-count','custom-ai-video-45-count','custom-ai-video-90-count'].forEach(id => {
      const input=document.getElementById(id); input.value='1'; input.dispatchEvent(new Event('input',{bubbles:true}));
    });
    const management=document.querySelector('#custom-management-enabled'); management.checked=true; management.dispatchEvent(new Event('change',{bubbles:true}));
    const ads=document.querySelector('#custom-ad-management-enabled'); ads.checked=true; ads.dispatchEvent(new Event('change',{bubbles:true}));
    document.querySelectorAll('input[name="custom-platform"]').forEach(input => { input.checked=true; input.dispatchEvent(new Event('change',{bubbles:true})); });
    for(let index=1; index<20; index+=1) document.querySelector('#custom-youtube-increase').click();
    document.querySelectorAll('input[name="custom-youtube-addon"]').forEach(input => { input.checked=true; input.dispatchEvent(new Event('change',{bubbles:true})); });
    document.querySelector('#custom-package-form').requestSubmit(); document.querySelector('#custom-package-download').click();
  })()`);
  for (let attempt = 0; attempt < 100 && !(await evaluate(`location.pathname.endsWith('/quotation.html') && document.querySelector('#quotation-document') && !document.querySelector('#quotation-document').hidden`)); attempt += 1) await new Promise((resolve) => setTimeout(resolve, 50));
  const longQuote = await evaluate(`(() => ({ rows: document.querySelectorAll('#quotation-services tr').length, aiRows: Array.from(document.querySelectorAll('#quotation-services tr')).filter(row => row.firstChild.textContent === 'AI Videos').length, youtubeDetails: document.querySelector('#quotation-services tr:last-child td:last-child').textContent, amounts: (document.body.innerText.match(/Rs\\./g)||[]).length }))()`);
  assert.equal(longQuote.rows, 9);
  assert.equal(longQuote.aiRows, 2);
  assert.match(longQuote.youtubeDetails, /20 videos/);
  assert.equal(longQuote.amounts, 1);
  const longPages = await printPageCount();
  assert.ok(longPages >= 2, 'A long quotation should flow to at least two A4 pages');

  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  const mobileLayout = await evaluate(`(() => ({ viewport: innerWidth, scrollWidth: document.documentElement.scrollWidth, tableWidth: document.querySelector('.quotation-services table').getBoundingClientRect().width }))()`);
  assert.equal(mobileLayout.viewport, 390);
  assert.ok(mobileLayout.scrollWidth <= mobileLayout.viewport, 'Mobile quotation must not overflow horizontally');
  assert.ok(mobileLayout.tableWidth <= mobileLayout.viewport, 'Service table must fit the mobile viewport');
  await send('Emulation.clearDeviceMetricsOverride');

  await evaluate(`document.querySelector('#quotation-services tr:last-child td:last-child').textContent += ' ' + 'Extended selected requirement details. '.repeat(300)`);
  const exceptionalPages = await printPageCount();
  assert.ok(exceptionalPages >= 3, 'Exceptionally long selected details should continue beyond two pages without a hard limit');

  await evaluate(`(() => { const ref=new URLSearchParams(location.search).get('quote'); const key='zyntra.customPackageQuotation.v2.'+ref; const value=JSON.parse(localStorage.getItem(key)); value.issueDate='2020-01-01'; value.expiryDate='2020-01-29'; value.createdAt='2020-01-01T00:00:00.000Z'; localStorage.setItem(key,JSON.stringify(value)); sessionStorage.setItem(key,JSON.stringify(value)); window.name=''; })()`);
  await send('Page.reload', { ignoreCache: true });
  for (let attempt = 0; attempt < 100 && !(await evaluate(`document.readyState === 'complete' && document.querySelector('#quotation-expired')`)); attempt += 1) await new Promise((resolve) => setTimeout(resolve, 50));
  assert.equal(await evaluate(`document.querySelector('#quotation-expired').hidden`), false, 'Expired quotations must be marked clearly');

  await evaluate(`(() => { const ref=new URLSearchParams(location.search).get('quote'); const key='zyntra.customPackageQuotation.v2.'+ref; localStorage.setItem(key,'{"version":2,"broken":true}'); sessionStorage.setItem(key,'{"version":2,"broken":true}'); window.name=''; })()`);
  await send('Page.reload', { ignoreCache: true });
  for (let attempt = 0; attempt < 100 && !(await evaluate(`document.readyState === 'complete' && document.querySelector('#quotation-message')`)); attempt += 1) await new Promise((resolve) => setTimeout(resolve, 50));
  assert.equal(await evaluate(`document.querySelector('#quotation-message').hidden`), false, 'Malformed snapshots must show the recovery message');

  await evaluate(`(() => { const ref=new URLSearchParams(location.search).get('quote'); const key='zyntra.customPackageQuotation.v2.'+ref; localStorage.removeItem(key); sessionStorage.removeItem(key); window.name=''; history.replaceState(null,'','quotation.html'); })()`);
  await send('Page.reload', { ignoreCache: true });
  for (let attempt = 0; attempt < 100 && !(await evaluate(`document.readyState === 'complete' && document.querySelector('#quotation-message')`)); attempt += 1) await new Promise((resolve) => setTimeout(resolve, 50));
  assert.match(await evaluate(`document.querySelector('#quotation-message-text').textContent`), /No generated quotation was found/);

  await navigate('http://127.0.0.1:4173/quotation.html?quote=' + encodeURIComponent(regeneratedReference));
  for (let attempt = 0; attempt < 100 && !(await evaluate(`document.querySelector('#quotation-document') && !document.querySelector('#quotation-document').hidden`)); attempt += 1) await new Promise((resolve) => setTimeout(resolve, 50));
  assert.equal(await evaluate(`document.querySelector('#quotation-reference').textContent`), regeneratedReference, 'An earlier reference-keyed quotation must remain stable after later quotations are generated');

  await navigate('http://127.0.0.1:4173/index.html#build-your-package');
  await evaluate(`(() => {
    Storage.prototype.setItem = function () { throw new DOMException('Storage blocked', 'QuotaExceededError'); };
    ['custom-post-count','custom-video-25-count','custom-video-50-count','custom-story-count','custom-ai-video-90-count'].forEach(id => { const input=document.getElementById(id); input.value='0'; input.dispatchEvent(new Event('input',{bubbles:true})); });
    const ai=document.querySelector('#custom-ai-video-45-count'); ai.value='1'; ai.dispatchEvent(new Event('input',{bubbles:true}));
    const management=document.querySelector('#custom-management-enabled'); management.checked=false; management.dispatchEvent(new Event('change',{bubbles:true}));
    const ads=document.querySelector('#custom-ad-management-enabled'); ads.checked=false; ads.dispatchEvent(new Event('change',{bubbles:true}));
    const youtube=document.querySelector('#custom-youtube-enabled'); youtube.checked=false; youtube.dispatchEvent(new Event('change',{bubbles:true}));
    document.querySelector('#custom-package-form').requestSubmit();
    document.querySelector('#custom-package-download').click();
  })()`);
  for (let attempt = 0; attempt < 100 && !(await evaluate(`location.pathname.endsWith('/quotation.html') && document.querySelector('#quotation-document') && !document.querySelector('#quotation-document').hidden`)); attempt += 1) await new Promise((resolve) => setTimeout(resolve, 50));
  assert.equal(await evaluate(`document.querySelector('#quotation-services tr:first-child td:first-child').textContent`), 'AI Videos', 'The in-memory same-tab fallback must render when browser storage writes fail');

  // Exercise the actual controls, saved drafts, share links and print route.
  await navigate('http://127.0.0.1:4173/index.html?zpkg=1&posts=1&management=1&platforms=YouTube#build-your-package');
  const readOptions = `(() => ({
    page: document.querySelector('#custom-management-enabled').checked,
    ads: document.querySelector('#custom-ad-management-enabled').checked,
    platforms: [...document.querySelectorAll('[name="custom-platform"]:checked')].map(input => input.value)
  }))()`;
  assert.deepEqual(await evaluate(readOptions), { page: true, ads: false, platforms: ['YouTube'] });
  assert.equal(await evaluate(`document.querySelector('#custom-package-result').hidden`), true);

  const setOptions = (page, ads, count) => evaluate(`(() => {
    const set = (input, checked) => {
      input.checked = checked;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    };
    set(document.querySelector('#custom-management-enabled'), ${page});
    set(document.querySelector('#custom-ad-management-enabled'), ${ads});
    document.querySelectorAll('[name="custom-platform"]').forEach((input, index) => set(input, index < ${count}));
  })()`);
  const generated = () => evaluate(`(() => ({
    total: document.querySelector('#custom-card-total').textContent,
    rows: [...document.querySelectorAll('#custom-card-management > div')].map(row => [...row.children].map(el => el.textContent)),
    advertising: document.querySelector('#custom-card-notice').textContent,
    reference: JSON.parse(sessionStorage.getItem('zyntra.customPackageBuilder.v1')).quotationReference
  }))()`);
  for (const ads of [false, true]) {
    for (let count = 0; count <= 4; count++) {
      await setOptions(count > 0, ads, count);
      const expected = 1000 + (ads ? [6000, 7000, 8000, 9000, 10000] : [0, 3000, 4000, 5000, 6000])[count];
      assert.doesNotMatch(await evaluate(`document.querySelector('#custom-package-total').textContent`), /Rs\./);
      await evaluate(`document.querySelector('#custom-package-form').requestSubmit()`);
      const quote = await generated();
      assert.equal(quote.total, 'Rs. ' + expected.toLocaleString('en-US'));
      assert.deepEqual(quote.rows.map(row => row[0]), [
        ...(count ? ['Page Management'] : []), ...(ads ? ['Ad Campaign Management'] : [])
      ]);
      assert.doesNotMatch(JSON.stringify(quote.rows), /Rs\./);
      if (ads) assert.match(quote.advertising, /Advertising spend is charged separately\. Advertising platforms and campaign scope will be confirmed before work begins\./);
    }
  }
  const previous = await generated();
  await setOptions(true, true, 0);
  assert.equal(await evaluate(`document.querySelector('#custom-package-create').disabled`), true);
  assert.match(await evaluate(`document.querySelector('#custom-package-validation').textContent`), /Select at least one platform/);
  await setOptions(true, false, 4);
  await setOptions(true, true, 4);
  assert.deepEqual(await generated(), previous);
  assert.equal(await evaluate(`document.querySelector('#custom-package-download').disabled && document.querySelector('#custom-package-whatsapp').disabled`), true);

  await setOptions(true, true, 1);
  await evaluate(`document.querySelector('#custom-coupon-code').value='ZSCNO8000'; document.querySelector('#custom-coupon-apply').click()`);
  assert.match(await evaluate(`document.querySelector('#custom-coupon-status').textContent`), /higher than its discount value/);
  await evaluate(`document.querySelector('#custom-coupon-code').value='ZSCNO750'; document.querySelector('#custom-coupon-apply').click(); document.querySelector('#custom-package-form').requestSubmit()`);
  const withCoupon = await generated();
  assert.equal(withCoupon.total, 'Rs. 7,250');
  assert.equal(await evaluate(`document.querySelector('#custom-card-original-total').textContent`), 'Rs. 8,000');
  assert.doesNotMatch(await evaluate(`document.querySelector('#custom-package-card').textContent`), /ZSCNO750/);

  await evaluate(`Object.defineProperty(navigator, 'clipboard', { configurable:true, value:{ writeText(url) { window.testBuilderLink=url; return Promise.resolve(); } } }); document.querySelector('#custom-package-copy-link').click()`);
  const sharedUrl = new URL(await evaluate('window.testBuilderLink'));
  assert.equal(sharedUrl.searchParams.get('adManagement'), '1');
  assert.equal(sharedUrl.searchParams.get('platforms'), 'Facebook');
  assert.doesNotMatch(sharedUrl.href, /ZSCNO|7250/);

  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  for (const theme of ['light', 'dark']) {
    const appearance = await evaluate(`(() => {
      const root = document.documentElement;
      if (root.dataset.theme !== '${theme}') document.querySelector('[data-theme-toggle]').click();
      const panel = document.querySelector('#custom-platforms');
      const button = panel.querySelector('label:has(input:checked)');
      return { theme: root.dataset.theme, panel: getComputedStyle(panel).backgroundColor, label: getComputedStyle(button).color,
        overflow: panel.scrollWidth > panel.clientWidth, checked: document.querySelector('#custom-ad-management-enabled').checked };
    })()`);
    assert.equal(appearance.theme, theme);
    assert.equal(appearance.overflow, false);
    assert.equal(appearance.checked, true);
    assert.equal((await generated()).reference, withCoupon.reference);
    if (theme === 'light') assert.equal(appearance.panel, 'rgb(232, 241, 254)');
  }
  await send('Emulation.clearDeviceMetricsOverride');
  await evaluate(`document.querySelector('#custom-package-download').click()`);
  for (let attempt = 0; attempt < 100 && !(await evaluate(`location.pathname.endsWith('/quotation.html') && document.querySelector('#quotation-document') && !document.querySelector('#quotation-document').hidden`)); attempt += 1) await new Promise(resolve => setTimeout(resolve, 50));
  const printed = await evaluate(`(() => ({
    total: document.querySelector('#quotation-total').textContent,
    rows: [...document.querySelectorAll('#quotation-services tr')].map(row => [...row.cells].map(cell => cell.textContent)),
    text: document.querySelector('#quotation-document').innerText
  }))()`);
  assert.equal(printed.total, withCoupon.total);
  assert.deepEqual(printed.rows.slice(1), withCoupon.rows);
  assert.doesNotMatch(printed.text, /ZSCNO750|Ad boosting support/);
  assert.equal(await printPageCount(), 1);
  await navigate(sharedUrl.href);
  assert.deepEqual(await evaluate(readOptions), { page: true, ads: true, platforms: ['Facebook'] });
  assert.equal(await evaluate(`document.querySelector('#custom-package-result').hidden`), true);

  await evaluate(`document.querySelector('#custom-package-form').requestSubmit()`);
  await send('Fetch.enable', { patterns: [{ urlPattern: 'https://wa.me/*' }] });
  const outgoingWhatsApp = new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('WhatsApp navigation did not reach the browser')), 5000);
    const onMessage = async (event) => {
      const message = JSON.parse(event.data);
      if (message.method !== 'Fetch.requestPaused') return;
      cdp.socket.removeEventListener('message', onMessage);
      clearTimeout(timeout);
      try {
        await send('Fetch.failRequest', { requestId: message.params.requestId, errorReason: 'Aborted' });
        resolve(message.params.request.url);
      } catch (error) { reject(error); }
    };
    cdp.socket.addEventListener('message', onMessage);
  });
  await evaluate(`document.querySelector('#custom-package-whatsapp').click()`);
  const whatsapp = new URL(await outgoingWhatsApp);
  assert.equal(whatsapp.pathname, '/94706004033');
  const messageText = whatsapp.searchParams.get('text');
  assert.match(messageText, /Page Management\nManaged Platforms: Facebook\nAd Campaign Management/);
  assert.match(messageText, /FINAL PACKAGE TOTAL\nRs\. 8,000/);
  assert.equal((messageText.match(/Rs\./g) || []).length, 1);

  cdp.socket.close();
  console.log(JSON.stringify({ status: 'PASS', shortPages: 1, longPages, exceptionalPages, checked: ['initial gating', 'no live total', 'dirty snapshot', 'regeneration', 'posts-only', 'management', 'AI selections', 'quote-only YouTube', 'refresh stability', 'builder restoration', 'reference-isolated quotations', 'storage-blocked in-memory fallback', 'multi-page print', 'mobile overflow', 'expired state', 'missing/malformed recovery'] }));
}

run().catch((error) => {
  console.error(error.stack || error);
  process.exitCode = 1;
});
