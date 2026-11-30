import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DIAL_MAX_ANGLE,
  DIAL_MIN_ANGLE,
  angleToCategoryIndex,
  clampDialAngle,
  computeDraggedDialAngle,
  indexToDetentAngle,
  stepDialIndex,
} from './rotaryDial';

test('indexToDetentAngle maps 5 category stops evenly across -120 to +120 degrees', () => {
  assert.equal(indexToDetentAngle(0, 5), -120);
  assert.equal(indexToDetentAngle(1, 5), -60);
  assert.equal(indexToDetentAngle(2, 5), 0);
  assert.equal(indexToDetentAngle(3, 5), 60);
  assert.equal(indexToDetentAngle(4, 5), 120);
  assert.equal(indexToDetentAngle(-5, 5), -120);
  assert.equal(indexToDetentAngle(99, 5), 120);
});

test('angleToCategoryIndex snaps continuous angles to the nearest detent index', () => {
  assert.equal(angleToCategoryIndex(-120, 5), 0);
  assert.equal(angleToCategoryIndex(-95, 5), 0);
  assert.equal(angleToCategoryIndex(-85, 5), 1);
  assert.equal(angleToCategoryIndex(-10, 5), 2);
  assert.equal(angleToCategoryIndex(58, 5), 3);
  assert.equal(angleToCategoryIndex(120, 5), 4);
});

test('computeDraggedDialAngle rotates clockwise on right/up drag and clamps cleanly', () => {
  const turnedRight = computeDraggedDialAngle(-120, 60, 0, 1.5);
  assert.equal(turnedRight, -30);
  assert.equal(angleToCategoryIndex(turnedRight, 5), 2);

  const turnedUp = computeDraggedDialAngle(0, 0, -80, 1.5);
  assert.ok(turnedUp > 80);

  const overRotated = computeDraggedDialAngle(60, 400, -200, 1.5);
  assert.equal(overRotated, DIAL_MAX_ANGLE);

  const underRotated = computeDraggedDialAngle(-60, -400, 200, 1.5);
  assert.equal(underRotated, DIAL_MIN_ANGLE);
});

test('clampDialAngle and stepDialIndex stay strictly within valid bounds', () => {
  assert.equal(clampDialAngle(Number.NaN), DIAL_MIN_ANGLE);
  assert.equal(stepDialIndex(0, -1, 5), 0);
  assert.equal(stepDialIndex(0, 1, 5), 1);
  assert.equal(stepDialIndex(4, 1, 5), 4);
});
