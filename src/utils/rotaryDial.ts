/**
 * Pure rotary dial angle, detent, and Hall-effect throttle resistance math
 * for the hardware CategoryRotaryDial.
 */

export const DIAL_MIN_ANGLE = -120;
export const DIAL_MAX_ANGLE = 120;
export const DEFAULT_DRAG_SENSITIVITY = 1.45;
export const THROTTLE_OVERTRAVEL_MAX = 9;

export interface ThrottleDragState {
  /** Logical clamped angle within [DIAL_MIN_ANGLE, DIAL_MAX_ANGLE] used for detent selection. */
  logicalAngle: number;
  /** Visual angle with progressive spring resistance & rubber-band end-stop overtravel. */
  visualAngle: number;
  /** Normalized mechanical spring tension in [0, 1] for CSS ring glow & vibration cues. */
  tension: number;
  /** Direction of twist resistance (-1 counter-clockwise, 0 neutral, 1 clockwise). */
  twistDirection: -1 | 0 | 1;
  /** True when pulling firmly against the mechanical min or max end-stop. */
  atEndStop: boolean;
}

export function clampDialAngle(angle: number): number {
  if (!Number.isFinite(angle)) return DIAL_MIN_ANGLE;
  return Math.max(DIAL_MIN_ANGLE, Math.min(DIAL_MAX_ANGLE, angle));
}

export function indexToDetentAngle(index: number, totalStops: number): number {
  if (totalStops <= 1) return 0;
  const clampedIndex = Math.max(0, Math.min(totalStops - 1, Math.round(index)));
  const span = DIAL_MAX_ANGLE - DIAL_MIN_ANGLE;
  return DIAL_MIN_ANGLE + (clampedIndex / (totalStops - 1)) * span;
}

export function angleToCategoryIndex(angle: number, totalStops: number): number {
  if (totalStops <= 1) return 0;
  const clamped = clampDialAngle(angle);
  const ratio = (clamped - DIAL_MIN_ANGLE) / (DIAL_MAX_ANGLE - DIAL_MIN_ANGLE);
  return Math.max(0, Math.min(totalStops - 1, Math.round(ratio * (totalStops - 1))));
}

/**
 * Converts a pointer drag delta (pixels) into a clamped rotary angle in degrees.
 * Dragging right or up rotates clockwise; dragging left or down rotates counter-clockwise.
 */
export function computeDraggedDialAngle(
  startAngle: number,
  deltaX: number,
  deltaY: number,
  sensitivity: number = DEFAULT_DRAG_SENSITIVITY,
): number {
  const combinedDelta = deltaX - deltaY * 0.85;
  return clampDialAngle(startAngle + combinedDelta * sensitivity);
}

/**
 * Models progressive coil-spring resistance, detent magnetic drag, and soft mechanical
 * end-stop tension like a high-end Hall-effect electric scooter throttle.
 */
export function computeThrottleDragState(
  startAngle: number,
  deltaX: number,
  deltaY: number,
  totalStops: number,
  sensitivity: number = DEFAULT_DRAG_SENSITIVITY,
): ThrottleDragState {
  const combinedDelta = deltaX - deltaY * 0.85;
  const rawDeltaAngle = combinedDelta * sensitivity;
  const rawTarget = startAngle + rawDeltaAngle;

  // Progressive coil-spring damping: slight resistance increases as you twist further away from start
  const absDelta = Math.abs(rawDeltaAngle);
  const dampedDelta =
    Math.sign(rawDeltaAngle) * (absDelta / (1 + absDelta / 420));
  const dampedTarget = startAngle + dampedDelta;

  let visualAngle = dampedTarget;
  let atEndStop = false;
  let endStopLoad = 0;

  if (dampedTarget > DIAL_MAX_ANGLE) {
    const excess = dampedTarget - DIAL_MAX_ANGLE;
    const overtravel =
      THROTTLE_OVERTRAVEL_MAX * (1 - Math.exp(-excess / 28));
    visualAngle = DIAL_MAX_ANGLE + overtravel;
    atEndStop = excess > 2;
    endStopLoad = Math.min(1, excess / 40);
  } else if (dampedTarget < DIAL_MIN_ANGLE) {
    const excess = DIAL_MIN_ANGLE - dampedTarget;
    const overtravel =
      THROTTLE_OVERTRAVEL_MAX * (1 - Math.exp(-excess / 28));
    visualAngle = DIAL_MIN_ANGLE - overtravel;
    atEndStop = excess > 2;
    endStopLoad = Math.min(1, excess / 40);
  } else if (totalStops > 1) {
    // Subtle magnetic detent pull toward nearest stop while passing through a notch
    const nearestIdx = angleToCategoryIndex(dampedTarget, totalStops);
    const nearestDetent = indexToDetentAngle(nearestIdx, totalStops);
    const distToDetent = dampedTarget - nearestDetent;
    const stepSpan = (DIAL_MAX_ANGLE - DIAL_MIN_ANGLE) / (totalStops - 1);
    const normalizedDist = Math.abs(distToDetent) / (stepSpan * 0.5);
    // Gentle spring tug near detent center to mimic mechanical notch resistance
    const detentPull = Math.sin(Math.min(1, normalizedDist) * Math.PI) * 2.2;
    visualAngle = dampedTarget - Math.sign(distToDetent) * detentPull;
  }

  const logicalAngle = clampDialAngle(dampedTarget);
  const travelTension = Math.min(0.85, Math.abs(dampedDelta) / 150);
  const tension = Math.max(0, Math.min(1, Math.max(travelTension, 0.45 + endStopLoad * 0.55 * (atEndStop ? 1 : 0))));
  const twistDirection: -1 | 0 | 1 =
    Math.abs(rawDeltaAngle) < 2 ? 0 : rawDeltaAngle > 0 ? 1 : -1;

  return {
    logicalAngle,
    visualAngle,
    tension: Math.abs(rawDeltaAngle) < 1.5 ? 0 : tension,
    twistDirection,
    atEndStop,
  };
}

export function stepDialIndex(currentIndex: number, delta: number, totalStops: number): number {
  if (totalStops <= 0) return 0;
  return Math.max(0, Math.min(totalStops - 1, currentIndex + delta));
}
