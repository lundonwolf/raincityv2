import test from 'node:test';
import assert from 'node:assert/strict';
import type { BookingRecord } from '../data/scooterData.ts';
import type { BlogPostRecord } from './blogUtils.ts';
import {
  buildManualResearchPrompt,
  buildRepairJobWriteupPrompt,
  buildShopOperationsBrief,
  findMatchingServerPdfForModel,
  parseAndValidateAgentToolCalls,
  parseBatchManualQueue,
  scrubCustomerPiiFromPublicContent,
} from './shopAgentUtils.ts';

function makeBooking(overrides: Partial<BookingRecord> = {}): BookingRecord {
  return {
    id: 'RCS-1042',
    referenceId: 'RCS-1042',
    riderName: 'Alex Mercer',
    contactEmail: 'alex.mercer@example.com',
    contactPhone: '(206) 555-0194',
    scooterModel: 'Segway Ninebot Max G2',
    address: '1422 E Pine St, Capitol Hill, Seattle, WA',
    preferredDay: 'Wednesday',
    bookingDate: '2026-12-16',
    preferredWindow: '10:00 AM – 12:00 PM',
    serviceIds: ['tire-tube'],
    serviceTitles: ['Tubeless Tire Replacement'],
    estimatedLaborLabel: '$85',
    estimatedMinutes: 60,
    notes: 'Rear tubeless tire losing air after riding over glass',
    adminNotes: 'Bring 10x2.50 CST self-healing tire and PVR70 valve stem',
    status: 'ongoing',
    createdAtIso: '2026-12-15T18:00:00.000Z',
    updatedAtIso: '2026-12-16T16:00:00.000Z',
    ...overrides,
  };
}

function makeBlogPost(overrides: Partial<BlogPostRecord> = {}): BlogPostRecord {
  return {
    id: 'xiaomi-m365-manual',
    slug: 'xiaomi-m365-manual',
    title: 'Xiaomi M365 Pro Tire PSI & Torque Manual',
    category: 'manual',
    summary: 'Complete workshop specs, tire pressure, and folding stem torque specs for Xiaomi M365 Pro.',
    content: '## Specs\nRecommended PSI is 50–55 PSI.',
    scooterModels: ['Xiaomi M365 Pro'],
    errorCodes: ['E14'],
    tags: ['manual', 'tire-psi'],
    coverImageUrl: 'preset:tire',
    coverImageAlt: 'Scooter tire service',
    manualUrl: '',
    manualLabel: '',
    readTimeMinutes: 3,
    status: 'published',
    featured: false,
    authorName: 'Rain City Scooter',
    publishedAt: '2026-12-01',
    ...overrides,
  };
}

test('buildShopOperationsBrief categorizes active jobs, today route, and undocumented booked scooter models', () => {
  const bookings: BookingRecord[] = [
    makeBooking({
      id: 'RCS-1001',
      referenceId: 'RCS-1001',
      scooterModel: 'Segway Ninebot Max G2',
      status: 'ongoing',
      bookingDate: '2026-12-16',
    }),
    makeBooking({
      id: 'RCS-1002',
      referenceId: 'RCS-1002',
      scooterModel: 'Xiaomi M365 Pro',
      status: 'pending',
      bookingDate: '2026-12-17',
    }),
    makeBooking({
      id: 'RCS-1003',
      referenceId: 'RCS-1003',
      scooterModel: 'Kaabo Mantis King GT',
      status: 'confirmed',
      bookingDate: '2026-12-14', // overdue active job
    }),
    makeBooking({
      id: 'RCS-1004',
      referenceId: 'RCS-1004',
      scooterModel: 'Apollo City Pro 2024',
      status: 'completed',
      bookingDate: '2026-12-10',
    }),
  ];

  const blogPosts: BlogPostRecord[] = [makeBlogPost()];
  const serverPdfs = [
    {
      name: 'segway-ninebot-max-g2-user-manual.pdf',
      url: '/pdfs/segway-ninebot-max-g2-user-manual.pdf',
    },
  ];

  const brief = buildShopOperationsBrief(bookings, blogPosts, {
    todayDateKey: '2026-12-16',
    serverPdfs,
  });

  assert.equal(brief.ongoingJobs.length, 1);
  assert.equal(brief.ongoingJobs[0].referenceId, 'RCS-1001');
  assert.equal(brief.todayJobs.length, 1);
  assert.equal(brief.pendingReviewJobs.length, 1);
  assert.equal(brief.overdueActiveJobs.length, 1);
  assert.equal(brief.overdueActiveJobs[0].referenceId, 'RCS-1003');
  assert.equal(brief.recentCompletedJobs.length, 1);

  // Xiaomi M365 Pro is already documented in blogPosts; Ninebot Max G2, Kaabo Mantis King GT, and Apollo City Pro 2024 are not!
  const undocModels = brief.undocumentedBookedModels.map((m) => m.model);
  assert.equal(undocModels.includes('Xiaomi M365 Pro'), false);
  assert.equal(undocModels.includes('Segway Ninebot Max G2'), true);
  assert.equal(undocModels.includes('Kaabo Mantis King GT'), true);
  assert.equal(undocModels.includes('Apollo City Pro 2024'), true);

  const g2Entry = brief.undocumentedBookedModels.find((m) => m.model === 'Segway Ninebot Max G2');
  assert.equal(g2Entry?.matchingPdf?.url, '/pdfs/segway-ninebot-max-g2-user-manual.pdf');
});

test('scrubCustomerPiiFromPublicContent strips customer names, street addresses, emails, and phones while keeping shop contact & scooter specs', () => {
  const booking = makeBooking();
  const raw =
    'Repaired Segway Ninebot Max G2 (36V 15.3Ah, 10x2.50 tire) for Alex Mercer at 1422 E Pine St, Capitol Hill. Customer email alex.mercer@example.com and phone (206) 555-0194 or 425-555-0122. Contact workshop at ian@raincityscooter.com.';

  const clean = scrubCustomerPiiFromPublicContent(raw, [booking]);
  assert.equal(clean.includes('Alex Mercer'), false);
  assert.equal(clean.includes('1422 E Pine St'), false);
  assert.equal(clean.includes('alex.mercer@example.com'), false);
  assert.equal(clean.includes('555-0194'), false);
  assert.equal(clean.includes('425-555-0122'), false);
  // Preserves scooter specs, neighborhood, and shop email
  assert.equal(clean.includes('Segway Ninebot Max G2'), true);
  assert.equal(clean.includes('36V 15.3Ah'), true);
  assert.equal(clean.includes('10x2.50'), true);
  assert.equal(clean.includes('Capitol Hill'), true);
  assert.equal(clean.includes('ian@raincityscooter.com'), true);
});

test('parseAndValidateAgentToolCalls validates blog post, auto-embeds matching server PDF, and scrubs PII', () => {
  const booking = makeBooking();
  const serverPdfs = [
    {
      name: 'ninebot-max-g2-service-manual.pdf',
      url: '/assets/ninebot-max-g2-service-manual.pdf',
    },
  ];

  const actions = parseAndValidateAgentToolCalls(
    [
      {
        id: 'call-1',
        name: 'publish_or_draft_blog_post',
        arguments: {
          title: 'Segway Ninebot Max G2 User Manual & Tire PSI Guide',
          category: 'manual',
          summary:
            'Factory torque specs, tubeless tire PSI recommendations, and battery care for the Segway Ninebot Max G2.',
          content:
            '## Quick Specs\n:::specs\nTire Pressure: 42–48 PSI\nBattery: 36V 551Wh\n:::\n\nTested after call from Alex Mercer at 1422 E Pine St.',
          scooterModels: ['Segway Ninebot Max G2'],
          tags: ['manual', 'segway', 'tire-psi'],
        },
      },
    ],
    {
      bookings: [booking],
      blogPosts: [],
      serverPdfs,
      defaultPublishStatus: 'published',
      todayDateKey: '2026-12-16',
    },
  );

  assert.equal(actions.length, 1);
  const action = actions[0];
  assert.equal(action.kind, 'blog_post');
  assert.equal(action.valid, true);
  if (action.kind === 'blog_post') {
    assert.equal(action.draft.manualUrl, '/assets/ninebot-max-g2-service-manual.pdf');
    assert.equal(action.draft.content.includes(':::pdf /assets/ninebot-max-g2-service-manual.pdf'), true);
    assert.equal(action.draft.content.includes('Alex Mercer'), false);
    assert.equal(action.draft.content.includes('1422 E Pine St'), false);
    assert.equal(action.draft.status, 'published');
  }
});

test('parseAndValidateAgentToolCalls resolves bookings by referenceId and appends timestamped mechanic job notes', () => {
  const booking = makeBooking({ adminNotes: 'Initial intake complete.' });

  const actions = parseAndValidateAgentToolCalls(
    [
      {
        id: 'call-2',
        name: 'update_booking_job_details',
        arguments: {
          referenceId: '#rcs-1042',
          appendMechanicNote: 'Mounted new rear CST self-healing tire at 45 PSI and torqued axle nuts to 38 Nm.',
          status: 'in_progress',
          estimatedLaborLabel: '$95',
        },
      },
      {
        id: 'call-3',
        name: 'send_customer_job_update',
        arguments: {
          bookingId: 'RCS-1042',
          message: 'Your new rear tubeless tire is mounted and holding 45 PSI. Wrapping up final brake check now!',
        },
      },
    ],
    {
      bookings: [booking],
      blogPosts: [],
      todayDateKey: '2026-12-16',
    },
  );

  assert.equal(actions.length, 2);
  const jobUpdate = actions[0];
  assert.equal(jobUpdate.kind, 'booking_details');
  assert.equal(jobUpdate.valid, true);
  if (jobUpdate.kind === 'booking_details') {
    assert.equal(jobUpdate.mergedUpdates.status, 'ongoing');
    assert.equal(jobUpdate.mergedUpdates.estimatedLaborLabel, '$95');
    assert.match(jobUpdate.mergedUpdates.adminNotes, /Initial intake complete\./);
    assert.match(jobUpdate.mergedUpdates.adminNotes, /\[2026-12-16\] Mounted new rear CST/);
  }

  const msgAction = actions[1];
  assert.equal(msgAction.kind, 'booking_message');
  assert.equal(msgAction.valid, true);
});

test('parseBatchManualQueue deduplicates models and prompt builders enforce privacy & PDF hints', () => {
  const queue = parseBatchManualQueue(
    'Segway Ninebot Max G2\nKaabo Mantis King GT, segway ninebot max g2; Nami Klima',
  );
  assert.deepEqual(queue, ['Segway Ninebot Max G2', 'Kaabo Mantis King GT', 'Nami Klima']);

  const matched = findMatchingServerPdfForModel(
    ['Kaabo Mantis King GT'],
    'Kaabo Mantis King GT Manual',
    [{ name: 'kaabo_mantis_king_gt_manual.pdf', url: '/pdfs/kaabo_mantis_king_gt_manual.pdf' }],
  );
  assert.equal(matched?.url, '/pdfs/kaabo_mantis_king_gt_manual.pdf');

  const manualPrompt = buildManualResearchPrompt('Kaabo Mantis King GT', {
    publishStatus: 'published',
    matchingPdfUrl: matched?.url,
    matchingPdfLabel: matched?.label,
  });
  assert.match(manualPrompt, /:::pdf \/pdfs\/kaabo_mantis_king_gt_manual\.pdf/);

  const jobPrompt = buildRepairJobWriteupPrompt(makeBooking(), 'draft');
  assert.match(jobPrompt, /Never include the customer name/);
  assert.equal(jobPrompt.includes('Alex Mercer'), false);
  assert.equal(jobPrompt.includes('1422 E Pine St'), false);
});
