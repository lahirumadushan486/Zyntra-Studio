const MOBILE_SHOOT_CONFIG = Object.freeze({
  packageName: '5-Hour Mobile Shoot Package',
  packagePrice: 13000,
  duration: 'Up to 5 Hours of On-Location Shooting',
  whatsappNumber: '94706004033',
  storagePrefix: 'zyntra.mobileShootQuotation.v1.',
  publicPath: 'index.html#mobile-shooting',
  equipment: Object.freeze(['iPhone 17 Pro Max', 'DJI Osmo Mobile 7 Gimbal', 'LED Light Stick × 01']),
  included: Object.freeze(['Equipment Setup & Shoot Coordination', 'Travel within the agreed Colombo service area'])
});

(function () {
  'use strict';

  const root = document.querySelector('[data-mobile-shoot]');
  if (!root) return;

  root.querySelector('[data-share-page]')?.addEventListener('click', async function () {
    const status = root.querySelector('[data-page-share-status]');
    const shareData = { title: 'Zyntra Studio Mobile Shoot', text: 'Plan a mobile shoot with Zyntra Studio.', url: cleanPageUrl() };
    try {
      if (navigator.share) await navigator.share(shareData);
      else {
        await navigator.clipboard.writeText(shareData.url);
        status.textContent = 'Page link copied.';
      }
    } catch (error) {
      if (error.name !== 'AbortError') status.textContent = 'Sharing is unavailable. Use Copy Link instead.';
    }
  });

  root.querySelector('[data-copy-page]')?.addEventListener('click', async function () {
    const status = root.querySelector('[data-page-share-status]');
    try {
      await navigator.clipboard.writeText(cleanPageUrl());
      status.textContent = 'Page link copied.';
    } catch (error) {
      status.textContent = 'Copying is unavailable in this browser. Copy the address from the address bar.';
    }
  });

  const form = root.querySelector('[data-shoot-form]');
  if (!form) return;
  const quotation = root.querySelector('[data-shoot-quotation]');
  const quoteAlert = root.querySelector('[data-quotation-alert]');
  const formStatus = root.querySelector('[data-form-status]');
  const exportButtons = [...root.querySelectorAll('[data-download-quotation],[data-print-quotation],[data-quotation-whatsapp]')];
  const editingPanel = root.querySelector('[data-editing-requirements]');
  const editingContext = root.querySelector('[data-editing-context]');
  const locationStatus = root.querySelector('[data-location-status]');
  const dateInput = form.elements.shootDate;
  let currentSnapshot = null;
  let snapshotOutdated = false;

  function colomboParts() {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Colombo', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(new Date());
    return parts.reduce(function (values, part) {
      if (part.type !== 'literal') values[part.type] = part.value;
      return values;
    }, {});
  }

  function colomboToday() {
    const parts = colomboParts();
    return parts.year + '-' + parts.month + '-' + parts.day;
  }

  function colomboMinutesNow() {
    const parts = colomboParts();
    return Number(parts.hour) * 60 + Number(parts.minute);
  }

  function formatDate(isoDate) {
    const values = isoDate.split('-').map(Number);
    return new Intl.DateTimeFormat('en-GB', {
      day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC'
    }).format(new Date(Date.UTC(values[0], values[1] - 1, values[2])));
  }

  function addDays(isoDate, days) {
    const values = isoDate.split('-').map(Number);
    const date = new Date(Date.UTC(values[0], values[1] - 1, values[2] + days));
    return date.toISOString().slice(0, 10);
  }

  function formatTime(value) {
    if (!/^\d{2}:\d{2}$/.test(value)) return value;
    const values = value.split(':').map(Number);
    const suffix = values[0] >= 12 ? 'PM' : 'AM';
    const hour = values[0] % 12 || 12;
    return hour + ':' + String(values[1]).padStart(2, '0') + ' ' + suffix;
  }

  function formatRupees(amount) {
    return 'Rs. ' + amount.toLocaleString('en-US');
  }

  function clean(value) {
    return String(value || '').trim();
  }

  function selected(name) {
    return form.querySelector('input[name="' + name + '"]:checked')?.value || '';
  }

  function rawFormData() {
    return {
      fullName: clean(form.elements.fullName.value),
      businessName: clean(form.elements.businessName.value),
      contactNumber: clean(form.elements.contactNumber.value),
      captureType: selected('captureType'),
      shootDate: form.elements.shootDate.value,
      startTime: form.elements.startTime.value,
      locationArea: selected('locationArea'),
      shootAddress: clean(form.elements.shootAddress.value),
      mapsLink: clean(form.elements.mapsLink.value),
      shootSubject: form.elements.shootSubject.value,
      requirements: clean(form.elements.requirements.value),
      editingPreference: selected('editingPreference') || 'Shoot Only',
      editingRequirements: clean(form.elements.editingRequirements.value)
    };
  }

  function validateContact(value) {
    if (!/^[+\d][\d\s().-]*$/.test(value)) return false;
    const digits = value.replace(/\D/g, '');
    return digits.length >= 7 && digits.length <= 15;
  }

  function validateMapsLink(value) {
    if (!value) return true;
    try {
      const url = new URL(value);
      return url.protocol === 'https:' || url.protocol === 'http:';
    } catch (error) {
      return false;
    }
  }

  function setError(name, message) {
    const error = root.querySelector('[data-error-for="' + name + '"]');
    const controls = [...form.querySelectorAll('[name="' + name + '"]')];
    if (error) error.textContent = message || '';
    controls.forEach(function (control) {
      control.setAttribute('aria-invalid', message ? 'true' : 'false');
      if (error?.id) control.setAttribute('aria-describedby', error.id);
    });
  }

  root.querySelectorAll('[data-error-for]').forEach(function (error, index) {
    if (!error.id) error.id = 'shoot-error-' + index;
  });

  function validateForm() {
    const data = rawFormData();
    const errors = {};
    if (!data.fullName) errors.fullName = 'Enter your full name.';
    if (!data.contactNumber) errors.contactNumber = 'Enter a WhatsApp or contact number.';
    else if (!validateContact(data.contactNumber)) errors.contactNumber = 'Enter a practical local or international contact number.';
    if (!data.captureType) errors.captureType = 'Choose one capture type.';
    if (!data.shootDate) errors.shootDate = 'Choose a preferred shoot date.';
    else if (data.shootDate < colomboToday()) errors.shootDate = 'Choose today or a future date in Sri Lanka time.';
    if (!data.startTime) errors.startTime = 'Choose a preferred start time.';
    else if (data.shootDate === colomboToday()) {
      const timeParts = data.startTime.split(':').map(Number);
      if (timeParts[0] * 60 + timeParts[1] <= colomboMinutesNow()) errors.startTime = 'For today, choose a start time that has not already passed in Sri Lanka.';
    }
    if (!data.locationArea) errors.locationArea = 'Choose a location area.';
    if (!data.shootAddress) errors.shootAddress = 'Enter the exact shoot address.';
    if (!validateMapsLink(data.mapsLink)) errors.mapsLink = 'Enter a complete http or https link.';
    if (!data.shootSubject) errors.shootSubject = 'Choose the shoot subject.';
    if (!data.requirements) errors.requirements = 'Describe your shoot requirements.';

    ['fullName', 'businessName', 'contactNumber', 'captureType', 'shootDate', 'startTime', 'locationArea', 'shootAddress', 'mapsLink', 'shootSubject', 'requirements'].forEach(function (name) {
      setError(name, errors[name] || '');
    });
    const firstErrorName = Object.keys(errors)[0];
    if (firstErrorName) {
      const firstControl = form.querySelector('[name="' + firstErrorName + '"]');
      firstControl?.focus();
      formStatus.textContent = 'Please correct the highlighted fields before generating your quotation.';
      return null;
    }
    formStatus.textContent = '';
    return data;
  }

  function makeReference(issueDate) {
    const date = issueDate.replace(/-/g, '');
    const random = Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, '0');
    return 'ZMS-' + date + '-' + random;
  }

  function deepFreeze(value) {
    if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value;
    Object.values(value).forEach(deepFreeze);
    return Object.freeze(value);
  }

  function createSnapshot(data) {
    const issueDate = colomboToday();
    return deepFreeze({
      type: 'zyntra-mobile-shoot-quotation',
      version: 1,
      reference: makeReference(issueDate),
      issueDate: issueDate,
      expiryDate: addDays(issueDate, 28),
      client: { fullName: data.fullName, businessName: data.businessName, contactNumber: data.contactNumber },
      request: {
        captureType: data.captureType, shootDate: data.shootDate, startTime: data.startTime,
        locationArea: data.locationArea, shootAddress: data.shootAddress, mapsLink: data.mapsLink,
        shootSubject: data.shootSubject, requirements: data.requirements,
        editingPreference: data.editingPreference,
        editingRequirements: data.editingPreference === 'Shoot Only' ? '' : data.editingRequirements
      },
      package: {
        name: MOBILE_SHOOT_CONFIG.packageName, price: MOBILE_SHOOT_CONFIG.packagePrice,
        duration: MOBILE_SHOOT_CONFIG.duration, equipment: [...MOBILE_SHOOT_CONFIG.equipment],
        included: [...MOBILE_SHOOT_CONFIG.included]
      },
      travel: data.locationArea === 'Colombo Area' ? {
        status: 'Package total: Rs. 13,000. Exact location eligibility is subject to confirmation.',
        finalPayable: 'Rs. 13,000, subject to Colombo service-area confirmation.'
      } : {
        status: 'Additional travel charges require confirmation.',
        finalPayable: 'Pending travel confirmation.'
      }
    });
  }

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function addMeta(list, label, value) {
    const wrapper = document.createElement('div');
    wrapper.append(element('dt', label), element('dd', value));
    list.append(wrapper);
  }

  function addDetail(container, title, lines, mapsLink) {
    const section = document.createElement('section');
    section.append(element('h3', title));
    lines.filter(Boolean).forEach(function (line) { section.append(element('p', line)); });
    if (mapsLink) {
      const link = element('a', 'Open Google Maps link');
      link.href = mapsLink;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      section.append(link);
    }
    container.append(section);
  }

  function renderSnapshot(snapshot) {
    const meta = root.querySelector('[data-quote-meta]');
    const details = root.querySelector('[data-quote-details]');
    const total = root.querySelector('[data-quote-total]');
    const notes = root.querySelector('[data-quote-notes]');
    [meta, details, total, notes].forEach(function (node) { node.replaceChildren(); });
    root.querySelector('[data-quote-kind]').textContent = snapshot.request.locationArea === 'Outside Colombo' ? 'Provisional Quotation' : 'Quotation';
    addMeta(meta, 'Reference', snapshot.reference);
    addMeta(meta, 'Issue date', formatDate(snapshot.issueDate));
    addMeta(meta, 'Valid until', formatDate(snapshot.expiryDate));
    addDetail(details, 'Client', [snapshot.client.fullName, snapshot.client.businessName, snapshot.client.contactNumber]);
    addDetail(details, 'Shoot Request', [snapshot.request.captureType, snapshot.request.shootSubject, formatDate(snapshot.request.shootDate) + ' at ' + formatTime(snapshot.request.startTime), snapshot.request.requirements]);
    addDetail(details, 'Location', [snapshot.request.locationArea, snapshot.request.shootAddress], snapshot.request.mapsLink);
    addDetail(details, 'Package & Equipment', [snapshot.package.duration, ...snapshot.package.equipment, ...snapshot.package.included]);
    if (snapshot.request.editingPreference !== 'Shoot Only') {
      addDetail(details, 'Editing Enquiry — Separate quotation required', [snapshot.request.editingPreference, snapshot.request.editingRequirements]);
    }
    total.append(element('p', 'Shoot Package: ' + formatRupees(snapshot.package.price)));
    total.append(element('p', snapshot.travel.status));
    const payable = element('p');
    payable.append(element('span', 'Final payable total'), element('strong', snapshot.travel.finalPayable));
    total.append(payable);
    [
      'Final video editing and photo retouching are not included in the shoot package and are quoted separately.',
      'Additional shooting time or locations require a separate agreement.',
      'Availability and booking will be confirmed by Zyntra Studio. A quotation does not reserve the requested date.',
      'This reference is generated in your browser and is not a claim of storage in company records.'
    ].forEach(function (note) { notes.append(element('p', note)); });
    quotation.hidden = false;
  }

  function setOutdated(outdated) {
    snapshotOutdated = outdated;
    quoteAlert.hidden = !outdated;
    exportButtons.forEach(function (button) { button.disabled = outdated; });
  }

  function persistSnapshot(snapshot) {
    const key = MOBILE_SHOOT_CONFIG.storagePrefix + snapshot.reference;
    const json = JSON.stringify(snapshot);
    let stored = false;
    try { sessionStorage.setItem(key, json); stored = sessionStorage.getItem(key) === json; } catch (error) {}
    try { localStorage.setItem(key, json); stored = localStorage.getItem(key) === json || stored; } catch (error) {}
    return stored;
  }

  function printUrl(mode) {
    if (!currentSnapshot || snapshotOutdated) return '';
    if (!persistSnapshot(currentSnapshot)) {
      formStatus.textContent = 'Browser storage is unavailable, so the printable quotation cannot be opened.';
      return '';
    }
    return 'mobile-shoot-quotation.html?quote=' + encodeURIComponent(currentSnapshot.reference) + '&mode=' + encodeURIComponent(mode);
  }

  function buildWhatsAppUrl(message) {
    return 'https://wa.me/' + MOBILE_SHOOT_CONFIG.whatsappNumber + '?text=' + encodeURIComponent(message);
  }

  function usefulDraftLines(kind) {
    const data = rawFormData();
    const lines = ['Hello Zyntra Studio, I would like to discuss ' + kind + ' for a mobile shoot.'];
    if (data.fullName) lines.push('Name: ' + data.fullName);
    if (data.businessName) lines.push('Business: ' + data.businessName);
    if (data.captureType) lines.push('Capture type: ' + data.captureType);
    if (data.shootDate) lines.push('Preferred date: ' + data.shootDate);
    if (data.startTime) lines.push('Preferred time: ' + formatTime(data.startTime));
    if (data.locationArea) lines.push('Location area: ' + data.locationArea);
    if (data.shootAddress) lines.push('Address: ' + data.shootAddress);
    if (data.mapsLink && validateMapsLink(data.mapsLink)) lines.push('Maps: ' + data.mapsLink);
    if (data.shootSubject) lines.push('Shoot subject: ' + data.shootSubject);
    if (data.requirements) lines.push('Shoot requirements: ' + data.requirements);
    return { data: data, lines: lines };
  }

  function quotationMessage(snapshot) {
    const lines = [
      'Hello Zyntra Studio, I would like to submit this mobile shoot quotation enquiry.', '',
      'Reference: ' + snapshot.reference,
      'Client: ' + snapshot.client.fullName
    ];
    if (snapshot.client.businessName) lines.push('Business: ' + snapshot.client.businessName);
    lines.push(
      'Contact: ' + snapshot.client.contactNumber,
      'Capture type: ' + snapshot.request.captureType,
      'Preferred date/time: ' + formatDate(snapshot.request.shootDate) + ' at ' + formatTime(snapshot.request.startTime),
      'Location: ' + snapshot.request.locationArea,
      'Address: ' + snapshot.request.shootAddress
    );
    if (snapshot.request.mapsLink) lines.push('Maps: ' + snapshot.request.mapsLink);
    lines.push(
      'Shoot subject: ' + snapshot.request.shootSubject,
      'Requirements: ' + snapshot.request.requirements,
      'Package: 5-hour mobile shoot package',
      'Shoot Package: Rs. 13,000',
      'Travel status: ' + snapshot.travel.status,
      'Final payable total: ' + snapshot.travel.finalPayable
    );
    if (snapshot.request.editingPreference !== 'Shoot Only') {
      lines.push('Editing enquiry (separate quotation): ' + snapshot.request.editingPreference);
      if (snapshot.request.editingRequirements) lines.push('Editing requirements: ' + snapshot.request.editingRequirements);
    }
    lines.push('', 'Please confirm shoot availability and any applicable travel charges.');
    return lines.join('\n');
  }

  function updateEditingUi() {
    const capture = selected('captureType');
    const copy = capture === 'Photography Only'
      ? 'Photo retouching is charged separately. Ask us about retouching your shoot content or arranging a monthly editing package.'
      : capture === 'Video Only'
        ? 'Video editing is charged separately. Ask us about editing your shoot content or arranging a monthly editing package.'
        : 'Video editing and photo retouching are charged separately. Ask us about editing your shoot content or arranging a monthly editing package.';
    editingContext.textContent = copy;
    editingPanel.hidden = selected('editingPreference') === 'Shoot Only';
  }

  function updateLocationUi() {
    const area = selected('locationArea');
    locationStatus.textContent = area === 'Colombo Area'
      ? 'Package total: Rs. 13,000. Exact location eligibility is subject to confirmation.'
      : area === 'Outside Colombo'
        ? 'Shoot Package: Rs. 13,000. Additional travel charges require confirmation. Final payable total: Pending travel confirmation.'
        : 'Select an area to see the applicable travel status.';
  }

  function cleanPageUrl() {
    const base = document.querySelector('link[rel="canonical"]')?.href || (location.origin + location.pathname);
    const url = new URL(base, location.href);
    url.search = '';
    url.hash = 'mobile-shooting';
    return url.href;
  }

  dateInput.min = colomboToday();

  root.querySelector('[data-open-date]').addEventListener('click', function () {
    dateInput.focus();
    if (typeof dateInput.showPicker === 'function') {
      try { dateInput.showPicker(); return; } catch (error) {}
    }
    dateInput.click();
  });

  form.addEventListener('input', function (event) {
    const name = event.target.name;
    if (name) setError(name, '');
    if (currentSnapshot && !snapshotOutdated) setOutdated(true);
  });

  form.addEventListener('change', function (event) {
    if (event.target.name === 'captureType' || event.target.name === 'editingPreference') updateEditingUi();
    if (event.target.name === 'locationArea') updateLocationUi();
    if (currentSnapshot && !snapshotOutdated) setOutdated(true);
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    const data = validateForm();
    if (!data) return;
    currentSnapshot = createSnapshot(data);
    renderSnapshot(currentSnapshot);
    setOutdated(false);
    persistSnapshot(currentSnapshot);
    formStatus.textContent = 'Quotation generated from the details above.';
    quotation.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  root.querySelector('[data-download-quotation]').addEventListener('click', function () {
    const url = printUrl('download');
    if (url) window.open(url, '_blank', 'noopener');
  });

  root.querySelector('[data-print-quotation]').addEventListener('click', function () {
    const url = printUrl('print');
    if (url) window.open(url, '_blank', 'noopener');
  });

  root.querySelector('[data-quotation-whatsapp]').addEventListener('click', function () {
    if (!currentSnapshot || snapshotOutdated) return;
    window.open(buildWhatsAppUrl(quotationMessage(currentSnapshot)), '_blank', 'noopener');
  });

  root.querySelector('[data-travel-whatsapp]').addEventListener('click', function () {
    const draft = usefulDraftLines('travel arrangements');
    draft.lines.push('', 'Please confirm location eligibility and any additional travel charges.');
    window.open(buildWhatsAppUrl(draft.lines.join('\n')), '_blank', 'noopener');
  });

  root.querySelector('[data-editing-whatsapp]').addEventListener('click', function () {
    const draft = usefulDraftLines('editing options');
    if (draft.data.editingPreference !== 'Shoot Only') draft.lines.push('Editing preference: ' + draft.data.editingPreference);
    if (draft.data.editingRequirements) draft.lines.push('Editing requirements: ' + draft.data.editingRequirements);
    draft.lines.push('', 'I understand editing will be quoted separately from the shoot package.');
    window.open(buildWhatsAppUrl(draft.lines.join('\n')), '_blank', 'noopener');
  });

  updateEditingUi();
  updateLocationUi();
}());

export { MOBILE_SHOOT_CONFIG };
