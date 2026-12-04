'use strict';

const assert = require('node:assert/strict');

(async function () {
  const schema = await import('../js/quotation-schema.js');
  const baseSelection = {
    quantities: { posts: 0, video25: 0, video50: 0, stories: 0, aiVideo45: 0, aiVideo90: 0 },
    platforms: [],
    management: false,
    adCampaignManagement: false,
    youtube: { enabled: false, videos: [{ durationMinutes: 1 }], editingType: '', addOns: [] },
    coupon: null
  };

  const expectedPostTotals = new Map([[0, 0], [1, 1000], [10, 10000], [11, 10900], [19, 18100], [20, 18000], [21, 18900]]);
  expectedPostTotals.forEach(function (total, quantity) { assert.equal(schema.calculateStaticPostsPrice(quantity), total); });

  const mixed = JSON.parse(JSON.stringify(baseSelection));
  Object.assign(mixed.quantities, { posts: 11, video25: 1, video50: 1, stories: 1, aiVideo45: 1, aiVideo90: 1 });
  mixed.management = true;
  mixed.platforms = ['Facebook', 'Instagram'];
  mixed.youtube = { enabled: true, videos: [{ durationMinutes: 5 }, { durationMinutes: 12 }], editingType: 'advanced', addOns: ['thumbnail', 'subtitles'] };
  mixed.coupon = { code: 'ZSCNO750', amount: 750 };
  const snapshot = schema.createQuotationSnapshot({ reference: 'ZS-Q-TEST-MIXED', issueDate: '2026-10-30', selection: mixed, discountAmount: 750 });
  assert.ok(snapshot);
  assert.deepEqual(snapshot.services.map(function (service) { return service.id; }), ['posts', 'video25', 'video50', 'stories', 'aiVideo45', 'aiVideo90', 'pageManagement', 'youtube']);
  assert.equal(snapshot.totals.original, 30300);
  assert.equal(snapshot.totals.final, 29550);
  assert.equal(JSON.stringify(snapshot).includes('ZSCNO750'), false, 'Printable snapshot must not expose the coupon code');
  assert.ok(schema.normalizeAndValidateQuotationSnapshot(snapshot));

  const tampered = JSON.parse(JSON.stringify(snapshot));
  tampered.totals.final += 1;
  assert.equal(schema.normalizeAndValidateQuotationSnapshot(tampered), null);

  const platforms = ['Facebook', 'Instagram', 'TikTok', 'YouTube'];
  const snapshotFor = (selection, discountAmount = 0) => schema.createQuotationSnapshot({
    reference: 'ZS-Q-MANAGEMENT', issueDate: '2026-10-30', selection, discountAmount
  });
  const base = structuredClone(baseSelection);
  base.quantities.posts = 1;
  for (const adCampaignManagement of [false, true]) {
    for (let count = 0; count <= platforms.length; count++) {
      const selection = { ...base, management: count > 0, adCampaignManagement, platforms: platforms.slice(0, count) };
      const management = (adCampaignManagement ? [6000, 7000, 8000, 9000, 10000] : [0, 3000, 4000, 5000, 6000])[count];
      const result = snapshotFor(selection);
      assert.equal(result.totals.final, 1000 + management);
      assert.equal(result.monthly, count > 0 || adCampaignManagement);
      assert.deepEqual(result.services.map(row => row.service), ['Static Posts',
        ...(count ? ['Page Management'] : []), ...(adCampaignManagement ? ['Ad Campaign Management'] : [])]);
      if (count) assert.equal(result.services[1].details, 'Managed Platforms: ' + selection.platforms.join(', '));
      assert.doesNotMatch(JSON.stringify(result.services), /Rs\.|Ad boosting support/);
      assert.equal(result.notes.adBoostingSupportIncluded, false);
      assert.deepEqual(schema.normalizeAndValidateQuotationSnapshot(result), result);
    }
  }
  for (const platform of platforms) {
    assert.equal(snapshotFor({ ...base, management: true, platforms: [platform] }).totals.final, 4000);
  }
  assert.equal(snapshotFor({ ...base, management: true, adCampaignManagement: true }), null);
  const bundle = { ...base, management: true, adCampaignManagement: true, platforms: ['Facebook'] };
  assert.equal(snapshotFor(bundle, 8000), null, 'Coupon threshold uses discounted bundle price');
  assert.deepEqual(snapshotFor(bundle, 750).totals, { original: 8000, discount: 750, final: 7250 });
  assert.equal(snapshotFor({ ...bundle, management: false, platforms: [] }).totals.final, 7000);
  assert.equal(snapshotFor({ ...bundle, adCampaignManagement: false }).totals.final, 4000);

  // A previously issued combined-management quote retains the original charge and service.
  const legacy = {
    ...snapshotFor(bundle),
    version: 2,
    selection: { ...snapshotFor(bundle).selection },
    services: [{ id: 'posts', service: 'Static Posts', details: '1 post' },
      { id: 'management', service: 'Social Media Management', details: 'Platforms: Facebook' }],
    notes: { advertisingBudgetExcluded: true, adBoostingSupportIncluded: true, validityDays: 28 }
  };
  delete legacy.selection.adCampaignManagement;
  assert.deepEqual(schema.normalizeAndValidateQuotationSnapshot(legacy), legacy);
  const v1 = { ...legacy, version: 1, originalTotal: 8000, total: 8000 };
  assert.deepEqual(schema.normalizeAndValidateQuotationSnapshot(v1), legacy);

  const aiOnly = JSON.parse(JSON.stringify(baseSelection));
  aiOnly.quantities.aiVideo45 = 1;
  assert.ok(schema.createQuotationSnapshot({ reference: 'ZS-Q-AI', issueDate: '2026-10-30', selection: aiOnly, discountAmount: 0 }));

  assert.equal(schema.createQuotationSnapshot({ reference: 'ZS-Q-EMPTY', issueDate: '2026-10-30', selection: baseSelection, discountAmount: 0 }), null);
  const storyOnly = JSON.parse(JSON.stringify(baseSelection));
  storyOnly.quantities.stories = 1;
  assert.equal(schema.createQuotationSnapshot({ reference: 'ZS-Q-STORY', issueDate: '2026-10-30', selection: storyOnly, discountAmount: 0 }), null);
  const managementWithoutPlatform = JSON.parse(JSON.stringify(aiOnly));
  managementWithoutPlatform.management = true;
  assert.equal(schema.createQuotationSnapshot({ reference: 'ZS-Q-MGMT', issueDate: '2026-10-30', selection: managementWithoutPlatform, discountAmount: 0 }), null);

  const youtubeOnly = JSON.parse(JSON.stringify(baseSelection));
  youtubeOnly.youtube = { enabled: true, videos: [{ durationMinutes: 15 }], editingType: 'professional', addOns: [] };
  const quoteOnly = schema.createQuotationSnapshot({ reference: 'ZS-Q-YT', issueDate: '2026-10-30', selection: youtubeOnly, discountAmount: 0 });
  assert.equal(quoteOnly.quoteOnly, true);
  assert.equal(quoteOnly.totals.final, 0);

  console.log('Shared quotation schema, pricing, normalization and tamper tests: PASS');
}()).catch(function (error) {
  console.error(error.stack || error);
  process.exitCode = 1;
});
