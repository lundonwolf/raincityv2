import test from 'node:test';
import assert from 'node:assert/strict';
import { formatPhoneHref } from './phoneLinks';

test('formatPhoneHref formats 10-digit US numbers with +1', () => {
  assert.equal(formatPhoneHref('(425) 476-6177'), 'tel:+14254766177');
  assert.equal(formatPhoneHref('206.555.0199'), 'tel:+12065550199');
});

test('formatPhoneHref does not duplicate +1 when leading 1 or +1 is already present', () => {
  assert.equal(formatPhoneHref('1-425-476-6177'), 'tel:+14254766177');
  assert.equal(formatPhoneHref('+1 (425) 476-6177'), 'tel:+14254766177');
  assert.equal(formatPhoneHref('14254766177'), 'tel:+14254766177');
});

test('formatPhoneHref preserves international numbers and handles empty strings safely', () => {
  assert.equal(formatPhoneHref('+44 20 7946 0958'), 'tel:+442079460958');
  assert.equal(formatPhoneHref('   '), 'tel:');
});
