/**
 * Pure state helpers for the single-column Services Menu OS accordion rack.
 */

export function toggleServiceAccordionRow(expandedIds: string[], targetId: string): string[] {
  if (expandedIds.includes(targetId)) {
    return expandedIds.filter((id) => id !== targetId);
  }
  // If multiple rows are currently expanded (e.g., via "Expand all"), preserve others;
  // otherwise behave as a classic compact single-open accordion.
  if (expandedIds.length > 1) {
    return [...expandedIds, targetId];
  }
  return [targetId];
}

export function reconcileExpandedServiceIds(
  expandedIds: string[],
  visibleIds: string[],
): string[] {
  const visibleSet = new Set(visibleIds);
  const retained = expandedIds.filter((id) => visibleSet.has(id));
  if (retained.length > 0) {
    return retained;
  }
  return visibleIds.length > 0 ? [visibleIds[0]] : [];
}

export function areAllVisibleServicesExpanded(
  expandedIds: string[],
  visibleIds: string[],
): boolean {
  if (visibleIds.length === 0) return false;
  const expandedSet = new Set(expandedIds);
  return visibleIds.every((id) => expandedSet.has(id));
}

export function toggleExpandAllVisibleServices(
  expandedIds: string[],
  visibleIds: string[],
): string[] {
  if (visibleIds.length === 0) return [];
  if (areAllVisibleServicesExpanded(expandedIds, visibleIds)) {
    return [];
  }
  return [...visibleIds];
}

export function stepNextAccordionRow(expandedIds: string[], visibleIds: string[]): string[] {
  if (visibleIds.length === 0) return [];
  const currentId = expandedIds[0];
  const currentIndex = currentId ? visibleIds.indexOf(currentId) : -1;
  const nextIndex = currentIndex === -1 ? 0 : (currentIndex + 1) % visibleIds.length;
  return [visibleIds[nextIndex]];
}

export function cycleListValue<T>(items: readonly T[], current: T): T {
  if (items.length === 0) return current;
  const idx = items.indexOf(current);
  return items[(idx + 1 + items.length) % items.length];
}
