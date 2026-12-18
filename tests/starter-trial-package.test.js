const assert = require('node:assert/strict');
const fs = require('node:fs');

const index = fs.readFileSync('packages.html', 'utf8');
const offers = fs.readFileSync('offers.html', 'utf8');
const script = fs.readFileSync('script.js', 'utf8');
const assistant = fs.readFileSync('js/package-chat.js', 'utf8');

const landingStarter = index.slice(index.indexOf('data-package-id="starter-trial"'), index.indexOf('data-package-id="starter"'));
const starterPreview = index.slice(index.indexOf('data-package-id="starter"'), index.indexOf('data-package-id="custom-creative-project"'));
const offerStarter = offers.slice(offers.indexOf('id="offer-starter-trial"'), offers.indexOf('id="offer-facebook-management"'));
const assistantStarter = assistant.slice(assistant.indexOf("id: 'starter-trial'"), assistant.indexOf("id: 'starter'"));

[landingStarter, offerStarter, assistantStarter].forEach((source) => {
  assert.doesNotMatch(source, /Captions and hashtags/i);
  assert.doesNotMatch(source, /Monthly Content Plan|Monthly content planning/i);
  assert.match(source, /05 Creative Social Media Posts/);
  assert.match(source, /02 Basic Edited Videos (?:&mdash;|—) Up to 30 Seconds Each/);
  assert.match(source, /Monthly Performance Report/);
});

assert.match(landingStarter, /Rs\. 8,000<span>\/month<\/span>/);
assert.match(landingStarter, /Available exclusively to new clients/);
assert.match(landingStarter, /Maximum trial period of 1 month/);
assert.match(offerStarter, /Available exclusively for new clients for the first one month/);
assert.match(assistantStarter, /Available exclusively to new clients for the first one month/);
const offerWhatsappText = decodeURIComponent(offerStarter.match(/wa\.me\/94706004033\?text=([^\"]+)/)[1]);
assert.match(offerWhatsappText, /02 Basic Edited Videos — Up to 30 Seconds Each/);
assert.doesNotMatch(offerWhatsappText, /Captions and hashtags|Monthly Content Plan/i);

assert.match(script, /Starter Trial Package[\s\S]*02 Basic Edited Videos — Up to 30 Seconds Each[\s\S]*Maximum trial period: 1 month/);
assert.match(script, /selectedPackage === 'Starter Trial'/);
assert.match(script, /data\.id === 'starter-trial' \? data\.features\.join/);
assert.match(assistant, /packageItem\.id === 'starter-trial'[\s\S]*packageItem\.features\.forEach[\s\S]*Maximum trial period: 1 month/);

assert.match(starterPreview, /data-starter-preview[\s\S]*Choose Starter Package/);
assert.doesNotMatch(starterPreview, /Budget Monthly|Rs\. 19,000/);

console.log('Starter Trial package tests: PASS');
