import type { ScooterService, ServiceCategory } from '../data/scooterData';

export type CoreServiceIconKey =
  | 'tire-repair'
  | 'brake-adjustment'
  | 'electrical-diagnostics'
  | 'battery-health';

export interface CoreServiceSpecialty {
  key: CoreServiceIconKey;
  title: string;
  alt: string;
  targetServiceId: string;
  targetCategory: ServiceCategory;
  fallbackSummary: string;
}

export const CORE_SERVICE_SPECIALTIES: CoreServiceSpecialty[] = [
  {
    key: 'tire-repair',
    title: 'Tire Repair',
    alt: 'Electric scooter tubeless tire, machined hub rim, and tire lever icon',
    targetServiceId: 'tire-tube-labor',
    targetCategory: 'standup',
    fallbackSummary: 'Tubes, tubeless & solid swaps',
  },
  {
    key: 'brake-adjustment',
    title: 'Brake Adjustment',
    alt: 'Slotted disc brake rotor and hydraulic caliper icon',
    targetServiceId: 'brake-hydraulic-labor',
    targetCategory: 'standup',
    fallbackSummary: 'Pads, cables, rotors & bleeds',
  },
  {
    key: 'electrical-diagnostics',
    title: 'Electrical Diagnostics',
    alt: 'Digital electrical diagnostic circuit waveform and probe icon',
    targetServiceId: 'electrical-diagnosis',
    targetCategory: 'electrical',
    fallbackSummary: 'Error codes & fault isolation',
  },
  {
    key: 'battery-health',
    title: 'Battery Health Checks',
    alt: 'Lithium-ion scooter battery module with charge bars and health pulse icon',
    targetServiceId: 'electronics-hardware-labor',
    targetCategory: 'electrical',
    fallbackSummary: 'Voltage, load tests & pack swaps',
  },
];

export function resolveServiceIconKey(
  service: Pick<ScooterService, 'id' | 'title' | 'category'>,
): CoreServiceIconKey {
  const id = service.id.toLowerCase();
  const title = service.title.toLowerCase();

  if (id === 'tire-tube-labor') return 'tire-repair';
  if (id === 'brake-hydraulic-labor') return 'brake-adjustment';
  if (id === 'electrical-diagnosis') return 'electrical-diagnostics';
  if (id === 'electronics-hardware-labor' || id === 'mobility-scooter-labor') {
    return 'battery-health';
  }
  if (id === 'silver-tune-up' || id === 'gold-commuter' || id === 'comprehensive-service') {
    return 'brake-adjustment';
  }
  if (id === 'basic-inspection') {
    return 'electrical-diagnostics';
  }

  if (/\b(tire|tube|wheel|puncture|flat)\b/.test(title)) {
    return 'tire-repair';
  }
  if (/\b(brake|rotor|hydraulic|caliper|pad|tune)\b/.test(title)) {
    return 'brake-adjustment';
  }
  if (/\b(battery|charge|charging|capacity|pack|mobility)\b/.test(title)) {
    return 'battery-health';
  }
  if (/\b(electrical|diagnos|inspect|wiring|controller|error|throttle|display)\b/.test(title)) {
    return 'electrical-diagnostics';
  }

  switch (service.category) {
    case 'electrical':
      return 'electrical-diagnostics';
    case 'mobility':
      return 'battery-health';
    case 'standup':
      return 'tire-repair';
    case 'packages':
    default:
      return 'brake-adjustment';
  }
}

export function getServiceIconAlt(key: CoreServiceIconKey): string {
  const match = CORE_SERVICE_SPECIALTIES.find((item) => item.key === key);
  return match?.alt ?? 'Scooter repair service icon';
}
