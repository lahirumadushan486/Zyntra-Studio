'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const html = fs.readFileSync('build-your-package.html', 'utf8');
const script = fs.readFileSync('js/custom-package-builder.js', 'utf8');
const helper = fs.readFileSync('js/company-whatsapp.js', 'utf8');
const styles = fs.readFileSync('css/custom-package-builder.css', 'utf8');
const edge = fs.readFileSync('supabase/functions/share-package-quotation/index.ts', 'utf8');
const sql = fs.readFileSync('supabase/quotation-share-setup.sql', 'utf8');

assert.match(html, /id="custom-package-download"[\s\S]*id="custom-package-whatsapp"/);
assert.match(html, /id="custom-package-whatsapp"[^>]*aria-label="Send quotation to Zyntra Studio on WhatsApp"[^>]*disabled/);
assert.match(html, /<svg[^>]*aria-hidden="true"[\s\S]*<span>Send to WhatsApp<\/span>/);
assert.doesNotMatch(html, /custom-package-whatsapp-(?:retry|text|fallback)|Send Quotation Details Instead|Try Again/);

assert.match(helper, /const COMPANY_WHATSAPP_NUMBER = '94706004033'/);
assert.match(script, /cardWhatsappContact\.textContent = 'Call \/ WhatsApp: ' \+ formatLocalWhatsappNumber\(COMPANY_WHATSAPP_NUMBER\)/);
assert.doesNotMatch(script, /wa\.me|94706004033|947046004033/, 'The builder must use the shared URL helper');
const displayTotals = script.match(/function createCouponOutputTotals\(state\) \{[\s\S]*?\n  \}/);
const managementServices = script.match(/function managementServices\(state\) \{[\s\S]*?\n  \}/);
const start = script.indexOf('  function buildWhatsAppMessage');
const end = script.indexOf('  function resetWhatsAppButton', start);
assert.ok(displayTotals && start >= 0 && end > start, 'WhatsApp message, display totals and URL builders must exist');
const context = {
  AD_CAMPAIGN_NOTICE: 'Advertising spend is charged separately. Advertising platforms and campaign scope will be confirmed before work begins.',
  YOUTUBE_ADDONS: { thumbnail: 'Thumbnail Design', subtitles: 'Subtitles', introOutro: 'Intro / Outro', motionGraphics: 'Motion Graphics' },
  formatRupees: (amount) => 'Rs. ' + amount.toLocaleString('en-US'),
  encodeURIComponent
};
vm.createContext(context);
vm.runInContext(`${helper}\n${displayTotals[0]}\n${managementServices[0]}\n${script.slice(start, end)}`, context);

const state = {
  platforms: ['Facebook', 'Instagram'],
  quantities: { posts: 20, video25: 1, video50: 0, stories: 0, aiVideo45: 1, aiVideo90: 0 },
  management: true,
  adCampaignManagement: true,
  services: [
    { id: 'pageManagement', service: 'Page Management', details: 'Managed Platforms: Facebook, Instagram' },
    { id: 'adCampaignManagement', service: 'Ad Campaign Management', details: 'Monthly ad campaign setup, monitoring and audience targeting.' }
  ],
  youtube: { enabled: false, videoCount: 1, videos: [{ durationMinutes: 1 }], editingTypeLabel: '', addOns: [] },
  quoteOnly: false,
  total: 31500
};
const message = context.buildWhatsAppMessage(state, 'https://example.test/quotation');
assert.match(message, /Page Management\nManaged Platforms: Facebook, Instagram/);
assert.match(message, /Static Posts: 20/);
assert.match(message, /Professional Videos up to 25 seconds: 1/);
assert.match(message, /AI Videos up to 45 seconds: 1/);
assert.match(message, /Ad Campaign Management\nMonthly ad campaign setup/);
assert.match(message, /Advertising spend is charged separately/);
assert.match(message, /FINAL PACKAGE TOTAL\nRs\. 31,500/);
assert.match(message, /Quotation Image: https:\/\/example\.test\/quotation/);
assert.doesNotMatch(message, /Professional Videos up to 50 seconds|Simple Story Videos|AI Videos up to 1\.5 minutes/);
assert.equal((message.match(/Rs\./g) || []).length, 1, 'Message must contain only the final monetary total');

const multilingualMessage = message + '\nසිංහල පරීක්ෂාව & 100% + #';
const whatsappUrl = context.buildCompanyWhatsAppUrl(multilingualMessage);
assert.equal(context.buildCompanyWhatsAppUrl(), 'https://wa.me/94706004033');
assert.equal(whatsappUrl.indexOf('https://wa.me/94706004033?text='), 0);
assert.equal(decodeURIComponent(whatsappUrl.split('?text=')[1]), multilingualMessage, 'English, Sinhala, spaces, symbols and line breaks must round-trip through one encoding pass');

assert.match(script, /preparedWhatsappUrl = buildCompanyWhatsAppUrl\(buildWhatsAppMessage\(generatedState, ''\)\);/);
assert.match(script, /whatsappButton\.addEventListener\('click', function \(\) \{[\s\S]*if \(!isGenerated \|\| isDirty \|\| !preparedWhatsappUrl\)[\s\S]*var whatsappUrl = preparedWhatsappUrl;[\s\S]*window\.location\.assign\(whatsappUrl\);/);
const clickStart = script.indexOf("  whatsappButton.addEventListener('click'");
const clickEnd = script.indexOf("  window.addEventListener('pageshow'", clickStart);
const clickHandler = script.slice(clickStart, clickEnd);
assert.doesNotMatch(clickHandler, /\basync\b|\bawait\b|renderQuotationBlob|uploadQuotationImage|fetch\(/, 'Click navigation must not wait for image rendering or upload');
assert.doesNotMatch(clickHandler, /updateCard\(|calculatePackageTotal\(/, 'WhatsApp must use the latest explicitly generated snapshot');
assert.doesNotMatch(script, /window\.open\(|about:blank|prepareWhatsappWindow|uploadQuotationImage|setFormBusy/);
assert.doesNotMatch(script + html, /Send Quotation Details Instead|custom-package-whatsapp-fallback|Your latest quotation is ready in WhatsApp/);
assert.match(clickHandler, /if \(isWhatsappSharing\) return;/, 'Double clicks must be ignored');
assert.match(clickHandler, /if \(!hasUnexpiredQuotation\(\)\)/, 'Expired quotations must not be shared');
assert.match(script, /window\.setTimeout\(resetWhatsAppButton, 1500\)/, 'The opening state must recover if navigation is interrupted');
assert.match(script, /window\.addEventListener\('pageshow', resetWhatsAppButton\)/, 'The button must reset when the customer returns with Back');

assert.doesNotMatch(script, /renderQuotationBlob|html2canvas/, 'WhatsApp must remain independent of the removed PNG renderer');
assert.match(script, /window\.location\.assign\('quotation\.html\?quote='/, 'Quotation preview uses reference-keyed same-tab navigation');

assert.match(styles, /custom-package-builder__quotation-actions\{[^}]*grid-template-columns:repeat\(2,minmax\(0,1fr\)/);
assert.match(styles, /@media\(max-width:700px\)\{[^}]*custom-package-builder__quotation-actions\{grid-template-columns:minmax\(0,1fr\)/);

assert.match(sql, /'quotation-images', 'quotation-images', false, 8388608, array\['image\/png'\]/);
assert.match(sql, /alter table public\.quotation_share_requests enable row level security/);
assert.match(sql, /revoke all on table public\.quotation_share_requests from anon, authenticated/);
assert.match(edge, /SUPABASE_SERVICE_ROLE_KEY/);
assert.match(edge, /readDefaultKey\('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY'\)/);
assert.match(edge, /readDefaultKey\('SUPABASE_PUBLISHABLE_KEYS', 'SUPABASE_ANON_KEY'\)/);
assert.match(edge, /request\.headers\.get\('apikey'\) !== publishableKey/);
assert.doesNotMatch(script + html, /SUPABASE_SERVICE_ROLE_KEY|service_role\s*[:=]/i, 'No privileged key may appear in browser code');
assert.match(edge, /crypto\.randomUUID\(\) \+ '\.png'/);
assert.match(edge, /SIGNED_URL_SECONDS = 7 \* 24 \* 60 \* 60/);
assert.match(edge, /createSignedUrl\(objectName, SIGNED_URL_SECONDS\)/);
assert.match(edge, /MAX_IMAGE_BYTES = 8 \* 1024 \* 1024/);
assert.match(edge, /isRenderedQuotationPng\(imageBytes\)/);
assert.match(edge, /width === 2160/);
assert.match(edge, /RATE_LIMIT = 5/);
assert.match(edge, /hashClient\(rawClientAddress, secretKey\)/);
assert.match(edge, /validateAndPricePackage\(rawState\)/);
assert.doesNotMatch(edge, /(?:input|rawState|value)\.total/, 'Server must never trust a browser-submitted total');
assert.match(edge, /cleanupExpiredImages\(admin\)/);

console.log('Custom package WhatsApp sharing tests: PASS');
