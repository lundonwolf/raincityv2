import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SITE_SETTINGS, SCOOTER_SERVICES } from '../data/scooterData';
import {
  buildHomepageFaqItems,
  filterFaqItems,
  getFaqCategoryCounts,
} from './faqData';

test('buildHomepageFaqItems covers repair times, pricing, and warranty with live settings', () => {
  const customSettings = {
    ...DEFAULT_SITE_SETTINGS,
    hourlyRate: 55,
    warrantyDays: 45,
    dispatchPolicyNote: 'Parts and applicable tax are additional.',
    operatingDays: ['Monday', 'Saturday'] as typeof DEFAULT_SITE_SETTINGS.operatingDays,
    bookingTimeSlots: ['9:00 AM – 11:00 AM', '1:00 PM – 3:00 PM'],
  };

  const items = buildHomepageFaqItems(customSettings, SCOOTER_SERVICES);
  assert.equal(items.length, 9);
  assert.equal(items[0].index, '01');
  assert.equal(items[8].index, '09');

  const counts = getFaqCategoryCounts(items);
  assert.deepEqual(counts, {
    all: 9,
    'repair-times': 3,
    pricing: 3,
    warranty: 3,
  });

  const pricingItem = items.find((i) => i.id === 'pricing-breakdown');
  assert.ok(pricingItem?.answer.includes('$55/hour'));

  const windowsItem = items.find((i) => i.id === 'appointment-windows');
  assert.ok(windowsItem?.answer.includes('Monday and Saturday'));
  assert.ok(windowsItem?.answer.includes('9:00 AM – 11:00 AM'));

  const warrantyItem = items.find((i) => i.id === 'warranty-coverage');
  assert.ok(warrantyItem?.question.includes('45-day'));
});

test('filterFaqItems filters accurately by topic and returns all on all', () => {
  const items = buildHomepageFaqItems(DEFAULT_SITE_SETTINGS, SCOOTER_SERVICES);

  assert.equal(filterFaqItems(items, 'all').length, 9);
  assert.ok(filterFaqItems(items, 'repair-times').every((i) => i.topic === 'repair-times'));
  assert.ok(filterFaqItems(items, 'pricing').every((i) => i.topic === 'pricing'));
  assert.ok(filterFaqItems(items, 'warranty').every((i) => i.topic === 'warranty'));
});
