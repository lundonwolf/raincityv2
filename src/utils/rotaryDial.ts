/**
 * Pure rotary dial angle and detent math for the hardware CategoryRotaryDial.
 */

export const DIAL_MIN_ANGLE = -120;
export const DIAL_MAX_ANGLE = 120;
export const DEFAULT_DRAG_SENSITIVITY = 1.45;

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

export function stepDialIndex(currentIndex: number, delta: number, totalStops: number): number {
  if (totalStops <= 0) return 0;
  return Math.max(0, Math.min(totalStops - 1, currentIndex + delta));
}
