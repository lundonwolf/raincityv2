import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DIAL_MAX_ANGLE,
  DIAL_MIN_ANGLE,
  THROTTLE_OVERTRAVEL_MAX,
  angleToCategoryIndex,
  clampDialAngle,
  computeDraggedDialAngle,
  computeThrottleDragState,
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

test('computeThrottleDragState models progressive spring resistance and rubber-band end-stop tension', () => {
  const resting = computeThrottleDragState(0, 0, 0, 5);
  assert.equal(resting.tension, 0);
  assert.equal(resting.atEndStop, false);
  assert.equal(resting.twistDirection, 0);

  const lightTwist = computeThrottleDragState(-120, 40, 0, 5, 1.45);
  const heavyTwist = computeThrottleDragState(-120, 140, 0, 5, 1.45);
  assert.ok(lightTwist.tension > 0 && lightTwist.tension < heavyTwist.tension);
  assert.equal(heavyTwist.twistDirection, 1);
  // Progressive damping makes heavy twist advance slightly less than linear 1:1
  assert.ok(heavyTwist.logicalAngle < -120 + 140 * 1.45);

  // Pushing past max end-stop engages soft rubber-band overtravel capped strictly below THROTTLE_OVERTRAVEL_MAX
  const maxStop = computeThrottleDragState(120, 180, -40, 5, 1.45);
  assert.equal(maxStop.atEndStop, true);
  assert.equal(maxStop.logicalAngle, DIAL_MAX_ANGLE);
  assert.ok(maxStop.visualAngle > DIAL_MAX_ANGLE);
  assert.ok(maxStop.visualAngle <= DIAL_MAX_ANGLE + THROTTLE_OVERTRAVEL_MAX);
  assert.ok(maxStop.tension > 0.75);

  const minStop = computeThrottleDragState(-120, -180, 40, 5, 1.45);
  assert.equal(minStop.atEndStop, true);
  assert.equal(minStop.logicalAngle, DIAL_MIN_ANGLE);
  assert.ok(minStop.visualAngle < DIAL_MIN_ANGLE);
  assert.ok(minStop.visualAngle >= DIAL_MIN_ANGLE - THROTTLE_OVERTRAVEL_MAX);
});

test('clampDialAngle and stepDialIndex stay strictly within valid bounds', () => {
  assert.equal(clampDialAngle(Number.NaN), DIAL_MIN_ANGLE);
  assert.equal(stepDialIndex(0, -1, 5), 0);
  assert.equal(stepDialIndex(0, 1, 5), 1);
  assert.equal(stepDialIndex(4, 1, 5), 4);
});
