import type { ScooterService } from '../data/scooterData';

export function filterServicesByQuery(
  services: ScooterService[],
  rawQuery: string,
): ScooterService[] {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return services;

  return services.filter((service) => {
    const haystack = [
      service.title,
      service.shortLabel,
      service.categoryLabel,
      service.summary,
      ...service.includes,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(query);
  });
}

export function getAdjacentServiceId(
  services: ScooterService[],
  currentId: string,
  direction: -1 | 1,
): string | null {
  if (services.length === 0) return null;
  const currentIdx = services.findIndex((s) => s.id === currentId);
  if (currentIdx === -1) return services[0].id;
  const nextIdx = (currentIdx + direction + services.length) % services.length;
  return services[nextIdx]?.id ?? null;
}

export function getStepDirection(
  services: ScooterService[],
  previousId: string,
  nextId: string,
): -1 | 1 {
  const prevIdx = services.findIndex((s) => s.id === previousId);
  const nextIdx = services.findIndex((s) => s.id === nextId);
  if (prevIdx === -1 || nextIdx === -1 || prevIdx === nextIdx) return 1;
  return nextIdx > prevIdx ? 1 : -1;
}
