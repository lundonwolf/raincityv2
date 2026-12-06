import type { ScooterService, SiteSettings } from '../data/scooterData';
import type { AppRoute } from '../types/routes';
import { normalizeBookingLeadDays } from './bookingDates';

export type FaqTopic = 'repair-times' | 'pricing' | 'warranty';
export type FaqCategory = 'all' | FaqTopic;

export interface FaqItem {
  id: string;
  index: string;
  topic: FaqTopic;
  topicLabel: string;
  question: string;
  answer: string;
  actionLabel?: string;
  actionRoute?: AppRoute;
}

export const FAQ_CATEGORIES: { id: FaqCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'repair-times', label: 'Repair Times' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'warranty', label: 'Warranty' },
];

function findService(
  services: ScooterService[] | undefined,
  id: string,
): ScooterService | undefined {
  return services?.find((s) => s.id === id && s.active);
}

function formatDayList(days: readonly string[]): string {
  if (!days || days.length === 0) return 'Monday, Friday, Saturday, and Sunday';
  if (days.length === 1) return days[0];
  if (days.length === 2) return `${days[0]} and ${days[1]}`;
  return `${days.slice(0, -1).join(', ')}, and ${days[days.length - 1]}`;
}

export function buildHomepageFaqItems(
  settings: SiteSettings,
  services?: ScooterService[],
): FaqItem[] {
  const basic = findService(services, 'basic-inspection');
  const silver = findService(services, 'silver-tune-up');
  const gold = findService(services, 'gold-commuter');
  const diag = findService(services, 'electrical-diagnosis');

  const basicPrice = basic?.price ?? 30;
  const basicMins = basic?.durationMinutes ?? 30;
  const silverPrice = silver?.price ?? 65;
  const silverMins = silver?.durationMinutes ?? 45;
  const goldPrice = gold?.price ?? 110;
  const goldMins = gold?.durationMinutes ?? 75;
  const diagPrice = diag?.price ?? 45;
  const diagMins = diag?.durationMinutes ?? 40;

  const hourlyRate = Number.isFinite(settings.hourlyRate) ? settings.hourlyRate : 45;
  const warrantyDays = Number.isFinite(settings.warrantyDays) ? settings.warrantyDays : 30;
  const operatingDaysText = formatDayList(settings.operatingDays);
  const windowsText =
    settings.bookingTimeSlots && settings.bookingTimeSlots.length > 0
      ? settings.bookingTimeSlots.join(', ')
      : '10:00 AM – 12:00 PM, 12:00 PM – 2:30 PM, and 2:30 PM – 5:00 PM';

  const leadDays = normalizeBookingLeadDays(settings.bookingLeadDays, 3);
  const leadNoticeText =
    leadDays > 0
      ? ` Appointments require at least ${leadDays} ${leadDays === 1 ? 'day' : 'days'} advance notice so we can confirm scope and prep parts.`
      : '';

  const items: Omit<FaqItem, 'index'>[] = [
    {
      id: 'repair-duration',
      topic: 'repair-times',
      topicLabel: 'Repair Times',
      question: 'How long does a typical mobile scooter repair take?',
      answer: `Most on-site visits finish in a single appointment: a Basic Inspection takes about ${basicMins} minutes, a Silver Essential Tune-Up takes around ${silverMins} minutes, and a Gold Commuter Service takes roughly ${goldMins} minutes. Tire, tube, and brake repairs generally wrap up in 45–60 minutes at your location. If seized hardware or complex electrical bench work requires extra time, we discuss scope first and can arrange pickup.`,
      actionLabel: 'Book a Repair Window',
      actionRoute: '/book',
    },
    {
      id: 'appointment-windows',
      topic: 'repair-times',
      topicLabel: 'Repair Times',
      question: 'When are appointments available, and how do arrival windows work?',
      answer: `We currently dispatch mobile repairs on ${operatingDaysText} (${settings.hoursShort}) across these arrival windows: ${windowsText}.${leadNoticeText} Once you submit a request online, we confirm scooter compatibility and exact arrival timing before heading out, and you can follow live repair progress directly in My Account.`,
      actionLabel: 'Check Open Time Slots',
      actionRoute: '/book',
    },
    {
      id: 'special-order-parts',
      topic: 'repair-times',
      topicLabel: 'Repair Times',
      question: 'What happens if my scooter needs special-order parts?',
      answer:
        'Common consumables like tubes, tires, and brake pads are stocked on the mobile workbench for same-visit completion. If your scooter needs a model-specific controller, throttle, display, or battery pack, we verify compatibility first, keep your repair marked Ongoing while parts ship, and return to install and test-ride once everything arrives.',
    },
    {
      id: 'pricing-breakdown',
      topic: 'pricing',
      topicLabel: 'Pricing',
      question: 'How much do inspections, tune-ups, and general repair labor cost?',
      answer: `Basic Inspection is $${basicPrice}, Silver Essential Tune-Up is $${silverPrice}, Gold Commuter Service is $${goldPrice}, and Electrical Diagnosis is $${diagPrice} (up to ${diagMins} minutes). All other stand-up and mobility scooter repair labor is billed at $${hourlyRate}/hour. Package and hourly rates cover labor; replacement parts and applicable tax are quoted separately before work begins.`,
      actionLabel: 'View Full Pricing Menu',
      actionRoute: '/pricing',
    },
    {
      id: 'dispatch-and-payment',
      topic: 'pricing',
      topicLabel: 'Pricing',
      question: 'Are there any dispatch, travel, or upfront online booking fees?',
      answer: `${settings.dispatchPolicyNote} ${settings.bookingNoUpfrontNote} You only pay once the repair scope is approved and completed—never just to reserve a slot on the schedule.`,
      actionLabel: 'Schedule With $0 Upfront',
      actionRoute: '/book',
    },
    {
      id: 'electrical-diag-credit',
      topic: 'pricing',
      topicLabel: 'Pricing',
      question: 'Is the electrical diagnosis fee credited if I move forward with the repair?',
      answer: `Yes. Electrical diagnosis ($${diagPrice} for up to ${diagMins} minutes) is credited toward your repair quote when the quote includes the same troubleshooting work. We also never charge duplicate labor for adjustments already covered inside a selected service package.`,
      actionLabel: 'Compare Service Packages',
      actionRoute: '/pricing',
    },
    {
      id: 'warranty-coverage',
      topic: 'warranty',
      topicLabel: 'Warranty',
      question: `What does the ${warrantyDays}-day workmanship warranty cover?`,
      answer:
        settings.warrantyHighlightNote ||
        `Repair labor performed by ${settings.businessName} carries a ${warrantyDays}-day workmanship warranty from the completion date. Covered issues include improper installation, loose fasteners or brake adjustments, or a repaired issue recurring due to workmanship—our first remedy is correcting or repeating the affected labor at no charge.`,
      actionLabel: 'Read Full Warranty Policy',
      actionRoute: '/warranty',
    },
    {
      id: 'parts-warranty',
      topic: 'warranty',
      topicLabel: 'Warranty',
      question: 'Are shop-supplied and customer-supplied parts covered differently?',
      answer:
        settings.warrantyPartsNote ||
        `Replacement parts purchased through ${settings.businessName} carry the warranty offered by the applicable manufacturer or distributor. Customer-supplied parts carry no parts warranty—we warrant only our installation workmanship.`,
      actionLabel: 'Review Parts Guidelines',
      actionRoute: '/warranty',
    },
    {
      id: 'warranty-exclusions-batteries',
      topic: 'warranty',
      topicLabel: 'Warranty',
      question: 'What is excluded from warranty, and do you repair lithium batteries?',
      answer: `Normal wear items (brake pads, tires, tubes), road punctures, crashes, water intrusion, and post-repair modifications by third parties are excluded from workmanship coverage. ${settings.warrantyBatteriesNote}`,
      actionLabel: 'View Warranty & Terms',
      actionRoute: '/warranty',
    },
  ];

  return items.map((item, idx) => ({
    ...item,
    index: String(idx + 1).padStart(2, '0'),
  }));
}

export function filterFaqItems(items: FaqItem[], category: FaqCategory): FaqItem[] {
  if (category === 'all') return items;
  return items.filter((item) => item.topic === category);
}

export function getFaqCategoryCounts(items: FaqItem[]): Record<FaqCategory, number> {
  const counts: Record<FaqCategory, number> = {
    all: items.length,
    'repair-times': 0,
    pricing: 0,
    warranty: 0,
  };
  for (const item of items) {
    counts[item.topic] += 1;
  }
  return counts;
}
