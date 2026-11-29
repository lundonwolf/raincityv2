import type { ScooterService } from '../data/scooterData';

export type ServicePhotoKey =
  | 'basic-inspection'
  | 'silver-tune-up'
  | 'gold-commuter'
  | 'comprehensive-service'
  | 'electrical-diagnosis'
  | 'tire-tube-labor'
  | 'brake-hydraulic-labor'
  | 'electronics-hardware-labor'
  | 'mobility-scooter-labor';

export interface ServicePhotoMeta {
  alt: string;
  fallbackTitle: string;
}

export const SERVICE_PHOTO_META: Record<ServicePhotoKey, ServicePhotoMeta> = {
  'basic-inspection': {
    alt: 'Matte black commuter electric scooter prepared for a full mechanical and safety inspection in a dark Seattle studio',
    fallbackTitle: 'Basic Mechanical & Safety Inspection',
  },
  'silver-tune-up': {
    alt: 'Stainless torque wrench and digital tire pressure gauge tuning an electric scooter folding stem and brake assembly by a rainy Seattle window',
    fallbackTitle: 'Silver Essential Tune-Up',
  },
  'gold-commuter': {
    alt: 'Rain City Scooter mobile repair workshop stocked for Gold Commuter tune-up, brake pad swap, and connector service',
    fallbackTitle: 'Gold Commuter Service',
  },
  'comprehensive-service': {
    alt: 'Electric scooter suspension fork, machined steering headset bearings, hydraulic shock, and precision hex tools on a dark mechanic bench',
    fallbackTitle: 'Comprehensive Scooter Overhaul',
  },
  'electrical-diagnosis': {
    alt: 'Digital multimeter probes measuring voltage on a waterproof electric scooter wiring harness and illuminated handlebar display',
    fallbackTitle: 'Electrical System Diagnosis',
  },
  'tire-tube-labor': {
    alt: 'New 10-inch electric scooter pneumatic tire, heavy-duty butyl inner tube with brass valve stem, hub motor rim, and stainless tire levers',
    fallbackTitle: 'Tire, Tube & Solid Tire Labor',
  },
  'brake-hydraulic-labor': {
    alt: 'Electric scooter slotted stainless steel disc brake rotor, hydraulic brake caliper, and wheel hub assembly',
    fallbackTitle: 'Brake, Rotor & Hydraulic Labor',
  },
  'electronics-hardware-labor': {
    alt: 'Finned aluminum brushless motor controller, sealed lithium-ion scooter battery pack with XT60 connector, and thumb throttle module',
    fallbackTitle: 'Controller, Battery & Hardware Labor',
  },
  'mobility-scooter-labor': {
    alt: 'Modern four-wheel electric mobility scooter beside a digital battery load tester and mechanic tool roll in a clean workshop',
    fallbackTitle: 'Mobility Scooter Service & Labor',
  },
};

const DIRECT_PHOTO_KEYS = new Set<string>(Object.keys(SERVICE_PHOTO_META));

export function resolveServicePhotoKey(
  service: Pick<ScooterService, 'id' | 'title' | 'category'>,
): ServicePhotoKey {
  const id = service.id.toLowerCase();
  if (DIRECT_PHOTO_KEYS.has(id)) {
    return id as ServicePhotoKey;
  }

  const title = service.title.toLowerCase();
  if (/\b(mobility|4-wheel|four-wheel)\b/.test(title)) return 'mobility-scooter-labor';
  if (/\b(tire|tube|puncture|flat|solid)\b/.test(title)) return 'tire-tube-labor';
  if (/\b(brake|rotor|hydraulic|caliper|pad)\b/.test(title)) return 'brake-hydraulic-labor';
  if (/\b(diagnos|error|wiring|no-power|short)\b/.test(title)) return 'electrical-diagnosis';
  if (/\b(controller|battery|throttle|display|motor|bearing|steering)\b/.test(title)) {
    return 'electronics-hardware-labor';
  }
  if (/\b(overhaul|comprehensive|suspension)\b/.test(title)) return 'comprehensive-service';
  if (/\b(gold|commuter)\b/.test(title)) return 'gold-commuter';
  if (/\b(silver|tune|tune-up)\b/.test(title)) return 'silver-tune-up';
  if (/\b(inspect|inspection|safety)\b/.test(title)) return 'basic-inspection';

  switch (service.category) {
    case 'mobility':
      return 'mobility-scooter-labor';
    case 'electrical':
      return 'electrical-diagnosis';
    case 'standup':
      return 'tire-tube-labor';
    case 'packages':
    default:
      return 'silver-tune-up';
  }
}

export function getServicePhotoMeta(key: ServicePhotoKey): ServicePhotoMeta {
  return SERVICE_PHOTO_META[key];
}
