import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DISASSEMBLY_GUIDES_CATALOG,
  filterDisassemblyGuides,
  formatDisassemblyGuidePlainText,
  getDisassemblyBrandStats,
  getDisassemblyDifficultyCounts,
  getDisassemblyTotalStepCount,
} from './disassemblyGuides';

test('disassembly catalog has unique ids/slugs, complete steps, tools, safety notes, and zero travel-fee mentions', () => {
  assert.ok(DISASSEMBLY_GUIDES_CATALOG.length >= 7);

  const ids = new Set<string>();
  const slugs = new Set<string>();
  const forbiddenTravelFee = /\b(no travel fee|\$0 travel|zero travel|no dispatch fee|zero dispatch)\b/i;

  for (const guide of DISASSEMBLY_GUIDES_CATALOG) {
    assert.equal(ids.has(guide.id), false, `Duplicate id: ${guide.id}`);
    assert.equal(slugs.has(guide.slug), false, `Duplicate slug: ${guide.slug}`);
    ids.add(guide.id);
    slugs.add(guide.slug);

    assert.ok(guide.models.length >= 2, `${guide.id} should cover multiple models`);
    assert.ok(guide.tools.length >= 5, `${guide.id} should list at least 5 tools`);
    assert.ok(guide.safetyWarning.length >= 30, `${guide.id} should include a safety warning`);
    assert.ok(guide.subsystems.length >= 2, `${guide.id} should have multiple subsystem sections`);
    assert.ok(guide.reassemblyChecklist.length >= 3, `${guide.id} should include reassembly steps`);
    assert.ok(guide.commonPitfalls.length >= 2, `${guide.id} should note common pitfalls`);
    assert.ok(guide.sources.length >= 1, `${guide.id} should attribute research sources`);

    for (const sub of guide.subsystems) {
      assert.ok(sub.steps.length >= 2, `${guide.id}/${sub.id} should have at least 2 steps`);
    }

    const exported = formatDisassemblyGuidePlainText(guide);
    assert.equal(
      forbiddenTravelFee.test(exported),
      false,
      `${guide.id} must not mention travel/dispatch fee waivers`,
    );
  }

  assert.ok(getDisassemblyTotalStepCount(DISASSEMBLY_GUIDES_CATALOG) >= 60);
});

test('filterDisassemblyGuides filters accurately by brand, difficulty, component, and search query', () => {
  const byBrand = filterDisassemblyGuides(DISASSEMBLY_GUIDES_CATALOG, {
    brand: 'Segway Ninebot',
  });
  assert.equal(byBrand.length, 1);
  assert.equal(byBrand[0].slug, 'segway-ninebot-max-g30-g2');

  const advanced = filterDisassemblyGuides(DISASSEMBLY_GUIDES_CATALOG, {
    difficulty: 'advanced',
  });
  assert.ok(advanced.length >= 2);
  assert.ok(advanced.every((g) => g.difficulty === 'advanced'));

  const withBrakes = filterDisassemblyGuides(DISASSEMBLY_GUIDES_CATALOG, {
    component: 'brakes-fender',
  });
  assert.ok(withBrakes.some((g) => g.id === 'xiaomi-m365-pro-2'));
  assert.ok(withBrakes.some((g) => g.id === 'apollo-ghost-phantom-kaabo-mantis'));

  const byTool = filterDisassemblyGuides(DISASSEMBLY_GUIDES_CATALOG, {
    query: 'boiling water',
  });
  assert.equal(byTool.length, 1);
  assert.equal(byTool[0].id, 'hiboy-s2-s2-pro');

  const byRim = filterDisassemblyGuides(DISASSEMBLY_GUIDES_CATALOG, {
    query: 'split-rim',
  });
  assert.ok(byRim.some((g) => g.id === 'dualtron-victor-vsett-10-plus'));

  const noMatch = filterDisassemblyGuides(DISASSEMBLY_GUIDES_CATALOG, {
    query: 'nonexistent-flux-capacitor-999',
  });
  assert.equal(noMatch.length, 0);
});

test('stats helpers return consistent brand and difficulty totals', () => {
  const brandStats = getDisassemblyBrandStats(DISASSEMBLY_GUIDES_CATALOG);
  const brandSum = brandStats.reduce((sum, item) => sum + item.guideCount, 0);
  assert.equal(brandSum, DISASSEMBLY_GUIDES_CATALOG.length);

  const diffCounts = getDisassemblyDifficultyCounts(DISASSEMBLY_GUIDES_CATALOG);
  assert.equal(diffCounts.all, DISASSEMBLY_GUIDES_CATALOG.length);
  assert.equal(
    diffCounts.beginner + diffCounts.intermediate + diffCounts.advanced,
    DISASSEMBLY_GUIDES_CATALOG.length,
  );
});

test('formatDisassemblyGuidePlainText includes header, warning, tools, steps, and checklist', () => {
  const guide = DISASSEMBLY_GUIDES_CATALOG[0];
  const text = formatDisassemblyGuidePlainText(guide);
  assert.ok(text.includes(guide.modelFamily));
  assert.ok(text.includes('SAFETY WARNING:'));
  assert.ok(text.includes('TOOLS REQUIRED:'));
  assert.ok(text.includes('REASSEMBLY CHECKLIST:'));
  assert.ok(text.includes('COMMON PITFALLS:'));
});
