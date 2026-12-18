'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');

const index = fs.readFileSync('packages.html', 'utf8');
const script = fs.readFileSync('script.js', 'utf8');
const assistant = fs.readFileSync('js/package-chat.js', 'utf8');
const styles = fs.readFileSync('style.css', 'utf8');
const assistantStyles = fs.readFileSync('css/package-chat.css', 'utf8');

const trialPosition = index.indexOf('data-package-id="starter-trial"');
const offerPosition = index.indexOf('data-package-id="starter-limited-offer"');
const starterPosition = index.indexOf('data-package-id="starter"');
assert.ok(trialPosition >= 0 && offerPosition > trialPosition && starterPosition > offerPosition,
  'The limited offer must appear between Starter Trial and the existing Starter card.');

const offerRecord = assistant.slice(
  assistant.indexOf("id: 'starter-limited-offer'"),
  assistant.indexOf("id: 'starter'", assistant.indexOf("id: 'starter-limited-offer'") + 1)
);

[
  "id: 'starter-limited-offer'",
  "name: 'STARTER PACKAGE'",
  "selectionName: 'Starter - Limited Offer'",
  "price: 'Rs. 13,000'",
  "originalPrice: 'Rs. 18,000'",
  "discount: '27.78% OFF'",
  "badge: 'NEW'",
  "offerLabel: 'LIMITED TIME OFFER'",
  "platforms: ['Facebook', 'Instagram']",
  '06 Social Media Posts (Static)',
  '02 Short Videos ( Up to 30 Seconds Each )',
  'Advanced Facebook & Instagram Management',
  '02 Ad Campaigns per Month',
  'Caption Writing & Content Uploading',
  'FREE Marketing Consultancy',
  'FREE Special-Day Posts (e.g. Poya Day)',
  'Advertising budget is paid separately by the client.'
].forEach((text) => assert.ok(offerRecord.includes(text), `Missing offer content: ${text}`));

assert.match(offerRecord, /An affordable monthly package combining creative content, Facebook and Instagram management, and two ad campaigns\./);
assert.doesNotMatch(offerRecord, /unlimited campaigns|unlimited videos|unlimited revisions|expiry|countdown|new clients?/i);
assert.match(script, /Starter Limited Offer — ' \+ offerAmount \+ offerPeriod/);
assert.match(script, /getLimitedOfferPreviewSummary/);
assert.match(styles, /starterLimitedOfferGlow/);
assert.match(assistantStyles, /packageChatOfferGlow/);
assert.match(styles + assistantStyles, /prefers-reduced-motion:reduce/);

const existingStarter = assistant.slice(assistant.indexOf("id: 'starter'"), assistant.indexOf("id: 'essential'"));
assert.match(existingStarter, /price: 'Rs\. 21,000'/);
assert.match(existingStarter, /10 Social Media Posts \(Static\)/);
assert.match(existingStarter, /02 Short Videos\/Reels \(30–60 Seconds\)/);

console.log('Starter Limited Offer package tests: PASS');
