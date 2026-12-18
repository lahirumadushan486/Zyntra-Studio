'use strict';

const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg' };

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((request, response) => {
      const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
      const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
      let file = path.resolve(root, relative);
      if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
      if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        response.writeHead(404); response.end('Not found'); return;
      }
      response.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
      fs.createReadStream(file).pipe(response);
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

async function waitForChrome(port) {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try { return await fetch('http://127.0.0.1:' + port + '/json/version').then((response) => response.json()); } catch (error) {}
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error('Chrome did not start');
}

async function connect(version) {
  const socket = new WebSocket(version.webSocketDebuggerUrl);
  const pending = new Map();
  const exceptions = [];
  let id = 0;
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (message.method === 'Runtime.exceptionThrown') {
      exceptions.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
    }
    if (!message.id) return;
    const request = pending.get(message.id);
    if (!request) return;
    pending.delete(message.id);
    if (message.error) request.reject(new Error(message.error.message));
    else request.resolve(message.result);
  });
  socket.addEventListener('close', () => {
    for (const request of pending.values()) request.reject(new Error('Chrome connection closed'));
    pending.clear();
  });
  return {
    socket,
    exceptions,
    send(method, params = {}, sessionId) {
      if (socket.readyState !== WebSocket.OPEN) return Promise.reject(new Error('Chrome connection closed'));
      return new Promise((resolve, reject) => {
        const requestId = ++id;
        pending.set(requestId, { resolve, reject });
        socket.send(JSON.stringify({ id: requestId, method, params, ...(sessionId ? { sessionId } : {}) }));
      });
    }
  };
}

async function run() {
  const server = await startServer();
  const baseUrl = 'http://127.0.0.1:' + server.address().port;
  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const profile = path.join(root, '.codex-mobile-shoot-' + process.pid);
  const debuggingPort = 9300 + (process.pid % 500);
  let cdp = null;
  const chrome = spawn(chromePath, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars', '--no-first-run',
    `--remote-debugging-port=${debuggingPort}`, `--user-data-dir=${profile}`, 'about:blank'
  ], { stdio: 'ignore', windowsHide: true });

  try {
    cdp = await connect(await waitForChrome(debuggingPort));
    const target = await cdp.send('Target.createTarget', { url: 'about:blank' });
    const attached = await cdp.send('Target.attachToTarget', { targetId: target.targetId, flatten: true });
    const session = attached.sessionId;
    const send = (method, params = {}) => cdp.send(method, params, session);
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Network.enable');
    await send('Network.setBlockedURLs', { urls: ['https://*'] });
    await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
    const evaluate = async (expression) => {
      const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
      return result.result.value;
    };
    const waitFor = async (expression) => {
      for (let attempt = 0; attempt < 150; attempt += 1) {
        if (await evaluate(expression)) return;
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
      throw new Error('Timed out: ' + expression);
    };
    const navigate = async (url) => {
      await send('Page.navigate', { url });
      await waitFor(`document.body !== null`);
    };
    const printPages = async () => {
      const result = await send('Page.printToPDF', { printBackground: true, preferCSSPageSize: true, displayHeaderFooter: false });
      const source = Buffer.from(result.data, 'base64').toString('latin1');
      const counts = Array.from(source.matchAll(/\/Count\s+(\d+)/g), (match) => Number(match[1]));
      return counts.length ? Math.max(...counts) : 0;
    };

    for (const route of ["admin-dashboard.html","admin-login.html","admin.html","admin","admin/","admin/index.html","admin/login","admin/login/","admin/login/index.html","client-login.html","client-portal.html","client-portal","client-portal/","client-portal/index.html","client-register.html","client/reset-password","client/reset-password/","client/reset-password/index.html","portal-access.html","portal","portal/","portal/index.html","portal/login","portal/login/","portal/login/index.html","portal/register","portal/register/","portal/register/index.html"]) {
      const retired = await fetch(baseUrl + '/' + route);
      assert.equal(retired.status, 200, route);
      assert.match(await retired.text(), /<body><\/body>/, route);
      await navigate(baseUrl + '/' + route + '?legacy=1#legacy');
      await waitFor(`location.pathname === '/' && !location.search && !location.hash && !!document.querySelector('#main')`);
    }
    assert.equal((await fetch(baseUrl + '/unrelated-missing-route')).status, 404);

    for (const width of [390, 1160, 1440]) {
      await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 800 });
      for (const page of ['index.html', 'offers.html', 'plan-mobile-shoot.html']) {
        await navigate(baseUrl + '/' + page);
        await waitFor(`location.pathname === '/${page}' && !!document.querySelector('[data-theme-toggle]')`);
        for (const theme of ['dark', 'light']) {
          const state = await evaluate(`(() => {
            const toggle = document.querySelector('[data-theme-toggle]');
            if (document.documentElement.dataset.theme !== '${theme}') toggle.click();
            const menu = document.querySelector('.hamburger');
            if (getComputedStyle(menu).display !== 'none' && menu.getAttribute('aria-expanded') !== 'true') menu.click();
            const actions = [...document.querySelectorAll('.nav-review-button, .facebook-link--header, .nav-cta, [data-theme-toggle]')];
            const rects = actions.map(node => node.getBoundingClientRect());
            return {
              portal: !!document.querySelector('.nav-portal-button, .footer-portal-access, a[href^="/portal"], a[href^="/admin"]'),
              overflow: document.documentElement.scrollWidth > innerWidth,
              actions: rects.length === 4 && rects.every(rect => rect.width > 0 && rect.left >= 0 && rect.right <= innerWidth + 1),
              separate: rects.every((a, i) => rects.slice(i + 1).every(b => a.right <= b.left + 1 || b.right <= a.left + 1 || a.bottom <= b.top + 1 || b.bottom <= a.top + 1))
            };
          })()`);
          assert.deepEqual(state, { portal: false, overflow: false, actions: true, separate: true }, page + ' ' + width + ' ' + theme);
        }
      }
    }
    await navigate(baseUrl + '/index.html#contact');
    await waitFor(`document.readyState === 'complete' && !!document.querySelector('#contact-form')`);
    const enquiryUrl = new URL(await evaluate(`(() => {
      const form = document.querySelector('#contact-form');
      const values = {
        fullName: 'Website Test', businessName: 'Test Business', phone: '0771234567',
        email: 'test@example.com', description: 'Public website enquiry test.'
      };
      for (const [name, value] of Object.entries(values)) form.elements[name].value = value;
      form.elements.service.selectedIndex = 1;
      form.elements.budget.selectedIndex = 1;
      form.elements.consent.checked = true;
      let outgoing;
      window.open = url => { outgoing = url; };
      form.requestSubmit();
      return outgoing;
    })()`));
    assert.equal(enquiryUrl.origin + enquiryUrl.pathname, 'https://wa.me/94706004033');
    assert.match(enquiryUrl.searchParams.get('text'), /Public website enquiry test/);

    const plannerUrl = baseUrl + '/plan-mobile-shoot.html';
    await navigate(baseUrl + '/index.html#mobile-shooting');
    await waitFor(`document.querySelector('[data-theme-toggle]') && document.querySelector('#mobile-shooting')`);
    assert.equal(await evaluate(`document.querySelectorAll('[data-shoot-form],[data-shoot-quotation]').length`), 0);
    assert.equal(await evaluate(`!!document.querySelector('.custom-builder-promo a[href="build-your-package.html"]') && !document.querySelector('#custom-package-form')`), true);
    assert.match(await evaluate(`document.querySelector('#mobile-shooting').textContent`), /Rs\. 13,000/);
    assert.equal(await evaluate(`(async () => {
      let copied;
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (value) => { copied = value; } } });
      document.querySelector('[data-copy-page]').click();
      await Promise.resolve();
      return copied;
    })()`), 'https://www.zyntrastudio.lk/#mobile-shooting');
    await evaluate(`if (document.documentElement.dataset.theme !== 'light') document.querySelector('[data-theme-toggle]').click()`);
    await evaluate(`document.querySelector('#mobile-shooting a[href="plan-mobile-shoot.html"]').click()`);
    await waitFor(`location.pathname === '/plan-mobile-shoot.html' && document.querySelector('#shoot-date')?.min`);
    assert.equal(await evaluate(`document.documentElement.dataset.theme`), 'light');
    await evaluate(`document.querySelector('.mobile-shoot__planner-nav a').click()`);
    await waitFor(`location.pathname === '/index.html' && location.hash === '#mobile-shooting'`);
    await navigate(baseUrl + '/index.html#mobile-shoot-form');
    await waitFor(`location.pathname === '/plan-mobile-shoot.html' && document.querySelector('#shoot-date')?.min`);
    await navigate(plannerUrl);
    await waitFor(`document.querySelector('#shoot-date')?.min`);
    assert.equal(await evaluate(`document.querySelectorAll('[data-shoot-form]').length`), 1);
    assert.equal(await evaluate(`document.querySelector('#shoot-date').type`), 'date');
    assert.equal(await evaluate(`document.querySelector('#shoot-time').type`), 'time');
    assert.match(await evaluate(`document.querySelector('#shoot-date').min`), /^\d{4}-\d{2}-\d{2}$/);
    await evaluate(`document.querySelector('[data-shoot-form]').requestSubmit()`);
    assert.match(await evaluate(`document.querySelector('[data-error-for="fullName"]').textContent`), /Enter your full name/);
    assert.equal(await evaluate(`document.querySelector('[data-shoot-quotation]').hidden`), true);

    const fill = (capture, area, editing, requirements) => evaluate(`(() => {
      const form = document.querySelector('[data-shoot-form]');
      const set = (name, value) => { const field=form.elements[name]; field.value=value; field.dispatchEvent(new Event('input',{bubbles:true})); field.dispatchEvent(new Event('change',{bubbles:true})); };
      const radio = (name, value) => { const field=[...form.querySelectorAll('[name="'+name+'"]')].find(item=>item.value===value); field.checked=true; field.dispatchEvent(new Event('change',{bubbles:true})); };
      const min=form.elements.shootDate.min.split('-').map(Number); const date=new Date(Date.UTC(min[0],min[1]-1,min[2]+2)).toISOString().slice(0,10);
      set('fullName','Nimali Perera'); set('businessName','Blue Lotus'); set('contactNumber','+94 77 123 4567');
      radio('captureType',${JSON.stringify(capture)}); set('shootDate',date); set('startTime','10:30'); radio('locationArea',${JSON.stringify(area)});
      set('shootAddress','12 Example Road, Colombo'); set('mapsLink','https://maps.google.com/?q=Colombo'); set('shootSubject','Products');
      set('requirements',${JSON.stringify(requirements)}); radio('editingPreference',${JSON.stringify(editing)}); set('editingRequirements','Clean product retouching and a short edit.');
      form.requestSubmit();
      return true;
    })()`);

    await fill('Photography & Video', 'Outside Colombo', 'Discuss a Monthly Editing Package', 'Capture products and the showroom.');
    await waitFor(`!document.querySelector('[data-shoot-quotation]').hidden`);
    const outside = await evaluate(`(() => {
      const ref=Object.keys(sessionStorage).map(k=>[k,sessionStorage.getItem(k)]).find(([k])=>k.startsWith('zyntra.mobileShootQuotation.v1.ZMS-'));
      return {
        reference: JSON.parse(ref[1]).reference,
        kind: document.querySelector('[data-quote-kind]').textContent,
        total: document.querySelector('[data-quote-total]').innerText,
        editing: document.querySelector('[data-quote-details]').innerText,
        helper: document.querySelector('[data-shoot-quotation] .mobile-shoot__hint').textContent
      };
    })()`);
    assert.match(outside.reference, /^ZMS-/);
    assert.equal(outside.kind, 'Provisional Quotation');
    assert.match(outside.total, /Shoot Package: Rs\. 13,000/);
    assert.match(outside.total, /Pending travel confirmation/);
    assert.match(outside.editing, /Separate quotation required/i);
    assert.match(outside.helper, /Tap Send/);

    const dirty = await evaluate(`(() => {
      const before=document.querySelector('[data-quote-meta]').innerText;
      const field=document.querySelector('#shoot-full-name'); field.value='Changed Name'; field.dispatchEvent(new Event('input',{bubbles:true}));
      return { before, after:document.querySelector('[data-quote-meta]').innerText, alert:document.querySelector('[data-quotation-alert]').textContent, disabled:[...document.querySelectorAll('[data-download-quotation],[data-print-quotation],[data-quotation-whatsapp]')].every(b=>b.disabled) };
    })()`);
    assert.equal(dirty.before, dirty.after);
    assert.match(dirty.alert, /Generate your quotation again/);
    assert.equal(dirty.disabled, true);

    for (const capture of ['Photography Only', 'Video Only', 'Photography & Video']) {
      await fill(capture, 'Colombo Area', 'Shoot Only', 'A concise shoot request.');
      const generated = await evaluate(`(() => ({ disabled:document.querySelector('[data-quotation-whatsapp]').disabled, text:document.querySelector('[data-quote-details]').innerText, total:document.querySelector('[data-quote-total]').innerText }))()`);
      assert.equal(generated.disabled, false);
      assert.match(generated.text, new RegExp(capture.replace('&','&')));
      assert.match(generated.total, /Rs\. 13,000/);
    }

    const whatsapp = await evaluate(`(() => { window.__shootOpen=''; window.open=(url)=>{window.__shootOpen=url}; document.querySelector('[data-quotation-whatsapp]').click(); return window.__shootOpen; })()`);
    const whatsappUrl = new URL(whatsapp);
    assert.equal(whatsappUrl.pathname, '/94706004033');
    const whatsappText = whatsappUrl.searchParams.get('text');
    assert.match(whatsappText, /Shoot Package: Rs\. 13,000/);
    assert.match(whatsappText, /Please confirm shoot availability/);
    assert.doesNotMatch(whatsappText, /%0A|%2520/);

    const shortReference = await evaluate(`document.querySelector('[data-quote-meta] dd').textContent`);
    for (const [action, mode] of [['download', 'download'], ['print', 'print']]) {
      const route = await evaluate(`(() => {
        window.__shootOpen = '';
        document.querySelector('[data-${action}-quotation]').click();
        return window.__shootOpen;
      })()`);
      assert.equal(route, 'mobile-shoot-quotation.html?quote=' + encodeURIComponent(shortReference) + '&mode=' + mode);
    }
    await navigate(baseUrl + '/mobile-shoot-quotation.html?quote=' + encodeURIComponent(shortReference));
    await waitFor(`!document.querySelector('#shoot-quotation-document').hidden && !document.querySelector('#shoot-quotation-print').disabled`);
    assert.equal(await printPages(), 1, 'Short mobile shoot quotation should print on one page');
    const printed = await evaluate(`document.querySelector('#shoot-quotation-document').innerText`);
    assert.match(printed, /MOBILE SHOOT QUOTATION/);
    assert.match(printed, /Quoted prices are valid for 28 days/);
    assert.doesNotMatch(printed, /Phone Price|Gimbal Price|Operator Price|Profit/);

    await navigate(plannerUrl);
    await waitFor(`document.querySelector('#shoot-date').min`);
    await fill('Photography & Video', 'Outside Colombo', 'Discuss One-Time Editing', 'Detailed requirement. '.repeat(85));
    const longReference = await evaluate(`document.querySelector('[data-quote-meta] dd').textContent`);
    await navigate(baseUrl + '/mobile-shoot-quotation.html?quote=' + encodeURIComponent(longReference));
    await waitFor(`!document.querySelector('#shoot-quotation-document').hidden`);
    assert.ok(await printPages() >= 2, 'Long requirements should flow to additional pages');

    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await navigate(plannerUrl);
    await waitFor(`document.querySelector('[data-shoot-form]')`);
    const mobile = await evaluate(`({ viewport:innerWidth, scrollWidth:document.documentElement.scrollWidth, dateWidth:document.querySelector('#shoot-date').getBoundingClientRect().width, buttons:[...document.querySelectorAll('#mobile-shoot-planner .btn')].every(button=>button.getBoundingClientRect().right<=innerWidth+1) })`);
    assert.ok(mobile.scrollWidth <= mobile.viewport);
    assert.ok(mobile.dateWidth > 200);
    assert.equal(mobile.buttons, true);
    assert.deepEqual(cdp.exceptions, [], 'Service and planner routes should have no uncaught JavaScript errors');

    console.log(JSON.stringify({ status: 'PASS', shortPages: 1, captures: 3, checked: ['all former portal routes', 'public headers at 390/1160/1440px in both themes', 'same-tab planner link', 'back link', 'legacy redirect', 'saved theme', 'required fields', 'fixed price', 'Sri Lanka date minimum', 'outside-Colombo provisional state', 'editing separation', 'immutable dirty snapshot', 'regeneration lockout', 'WhatsApp encoding', 'one-page print', 'multi-page overflow', 'mobile layout', 'custom builder preserved'] }));
  } finally {
    if (cdp) {
      try { await cdp.send('Browser.close'); } catch (error) {}
      try { cdp.socket.close(); } catch (error) {}
    }
    chrome.kill();
    await new Promise((resolve) => setTimeout(resolve, 400));
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch (error) {}
    await new Promise((resolve) => {
      server.close(resolve);
      server.closeAllConnections();
    });
  }
}

run().catch((error) => { console.error(error); process.exitCode = 1; });
