const STORAGE_PREFIX = 'zyntra.mobileShootQuotation.v1.';

(function () {
  'use strict';

  const documentElement = document.getElementById('shoot-quotation-document');
  const messageElement = document.getElementById('shoot-quotation-message');
  const messageText = document.getElementById('shoot-quotation-message-text');
  const printButton = document.getElementById('shoot-quotation-print');
  let printReady = false;

  function clean(value, maximum) {
    return typeof value === 'string' && value.length <= maximum ? value : null;
  }

  function validSnapshot(value) {
    if (!value || value.type !== 'zyntra-mobile-shoot-quotation' || value.version !== 1) return null;
    if (!/^ZMS-\d{8}-[A-Z0-9]{4}$/.test(value.reference || '')) return null;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value.issueDate || '') || !/^\d{4}-\d{2}-\d{2}$/.test(value.expiryDate || '')) return null;
    if (value.package?.price !== 13000 || value.package?.duration !== 'Up to 5 Hours of On-Location Shooting') return null;
    if (!['Photography Only', 'Video Only', 'Photography & Video'].includes(value.request?.captureType)) return null;
    if (!['Colombo Area', 'Outside Colombo'].includes(value.request?.locationArea)) return null;
    const strings = [
      [value.client?.fullName, 100], [value.client?.businessName, 120], [value.client?.contactNumber, 30],
      [value.request?.shootAddress, 400], [value.request?.mapsLink, 500], [value.request?.shootSubject, 50],
      [value.request?.requirements, 2000], [value.request?.editingPreference, 80], [value.request?.editingRequirements, 1000],
      [value.travel?.status, 180], [value.travel?.finalPayable, 120]
    ];
    if (strings.some(function (item) { return clean(item[0], item[1]) === null; })) return null;
    return value;
  }

  function readJson(storage, key) {
    try { return JSON.parse(storage.getItem(key) || 'null'); } catch (error) { return null; }
  }

  function readSnapshot() {
    const reference = new URLSearchParams(location.search).get('quote') || '';
    if (!/^ZMS-\d{8}-[A-Z0-9]{4}$/.test(reference)) return null;
    const key = STORAGE_PREFIX + reference;
    return validSnapshot(readJson(sessionStorage, key)) || validSnapshot(readJson(localStorage, key));
  }

  function formatDate(isoDate) {
    const values = isoDate.split('-').map(Number);
    return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC' })
      .format(new Date(Date.UTC(values[0], values[1] - 1, values[2])));
  }

  function formatTime(value) {
    const values = value.split(':').map(Number);
    return (values[0] % 12 || 12) + ':' + String(values[1]).padStart(2, '0') + ' ' + (values[0] >= 12 ? 'PM' : 'AM');
  }

  function addDefinition(list, label, value) {
    if (!value) return;
    const wrapper = document.createElement('div');
    const term = document.createElement('dt');
    const detail = document.createElement('dd');
    term.textContent = label;
    detail.textContent = value;
    wrapper.append(term, detail);
    list.append(wrapper);
  }

  function addRow(table, label, value) {
    const row = document.createElement('tr');
    const name = document.createElement('td');
    const detail = document.createElement('td');
    name.textContent = label;
    detail.textContent = value;
    row.append(name, detail);
    table.append(row);
  }

  function addNote(container, value, className) {
    const paragraph = document.createElement('p');
    paragraph.textContent = value;
    if (className) paragraph.className = className;
    container.append(paragraph);
  }

  function waitForAssets() {
    const logo = document.getElementById('shoot-quotation-logo');
    const logoReady = logo.complete ? Promise.resolve() : new Promise(function (resolve) {
      logo.addEventListener('load', resolve, { once: true });
      logo.addEventListener('error', resolve, { once: true });
    });
    const fontsReady = document.fonts?.ready || Promise.resolve();
    return Promise.all([logoReady, fontsReady]);
  }

  function showError(message) {
    messageText.textContent = message;
    messageElement.hidden = false;
    documentElement.hidden = true;
  }

  function render(snapshot) {
    const outside = snapshot.request.locationArea === 'Outside Colombo';
    document.getElementById('shoot-quotation-kind').textContent = outside ? 'PROVISIONAL QUOTATION' : 'SHOOT QUOTATION';
    document.getElementById('shoot-reference').textContent = snapshot.reference;
    document.getElementById('shoot-issued').textContent = formatDate(snapshot.issueDate);
    document.getElementById('shoot-expiry').textContent = formatDate(snapshot.expiryDate);
    document.getElementById('shoot-validity-date').textContent = 'Valid until: ' + formatDate(snapshot.expiryDate);
    document.title = 'Zyntra-Mobile-Shoot-Quotation-' + snapshot.reference;

    const client = document.getElementById('shoot-client-details');
    addDefinition(client, 'Client', snapshot.client.fullName);
    addDefinition(client, 'Business', snapshot.client.businessName);
    addDefinition(client, 'Contact', snapshot.client.contactNumber);
    addDefinition(client, 'Requested date', formatDate(snapshot.request.shootDate));
    addDefinition(client, 'Requested time', formatTime(snapshot.request.startTime));
    addDefinition(client, 'Location area', snapshot.request.locationArea);
    addDefinition(client, 'Address', snapshot.request.shootAddress);
    addDefinition(client, 'Maps link', snapshot.request.mapsLink);

    const services = document.getElementById('shoot-services');
    addRow(services, 'Capture Type', snapshot.request.captureType + (snapshot.request.captureType === 'Photography & Video' ? ' — shared within the same five-hour session' : ''));
    addRow(services, 'Shoot Subject', snapshot.request.shootSubject);
    addRow(services, 'Shoot Requirements', snapshot.request.requirements);
    addRow(services, 'Duration', snapshot.package.duration);
    if (snapshot.request.editingPreference !== 'Shoot Only') {
      addRow(services, 'Editing Enquiry', snapshot.request.editingPreference + '. Separate quotation required.' + (snapshot.request.editingRequirements ? ' ' + snapshot.request.editingRequirements : ''));
    }

    const included = document.getElementById('shoot-included');
    [...snapshot.package.equipment, 'Equipment Setup & Shoot Coordination', 'Travel within the agreed Colombo service area'].forEach(function (item) {
      const listItem = document.createElement('li');
      listItem.textContent = item;
      included.append(listItem);
    });

    document.getElementById('shoot-travel-status').textContent = snapshot.travel.status;
    document.getElementById('shoot-final-total').textContent = snapshot.travel.finalPayable;

    const notes = document.getElementById('shoot-notes');
    if (outside) addNote(notes, 'This is a Provisional Quotation. Additional travel charges and the final payable total require confirmation.');
    if (snapshot.request.editingPreference !== 'Shoot Only') {
      const preference = snapshot.request.editingPreference === 'Discuss One-Time Editing' ? 'one-time editing' : 'monthly editing package';
      addNote(notes, 'Editing enquiry: ' + preference + '. Editing services are excluded from this quotation and will be quoted separately.', 'mobile-shoot-document__editing');
    }
    addNote(notes, 'Final video editing and photo retouching are not included in the shoot package and are quoted separately.');
    addNote(notes, 'Additional shooting time or locations require a separate agreement.');
    addNote(notes, 'The requested date and time are subject to availability and booking confirmation by Zyntra Studio.');
    addNote(notes, 'This browser-generated reference is not a claim that the quotation is saved in company records.');

    messageElement.hidden = true;
    documentElement.hidden = false;
    waitForAssets().then(function () {
      printReady = true;
      printButton.disabled = false;
      const mode = new URLSearchParams(location.search).get('mode');
      if (mode === 'print' || mode === 'download') setTimeout(function () { window.print(); }, 150);
    });
  }

  printButton.addEventListener('click', function () {
    if (printReady) window.print();
  });

  const snapshot = readSnapshot();
  if (!snapshot) showError('This mobile shoot quotation could not be found or is incomplete. Return to the planner and generate it again.');
  else render(snapshot);
}());
