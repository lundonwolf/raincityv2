# Rain City Scooter Firestore Security Specification

## 1. Data Invariants
1. **Default Deny**: All unmatched paths are denied (`allow read, write: if false`).
2. **PII Isolation & Customer Self-Service**: `bookings` and `customers` contain personal contact details (`email`, `phone`, `address`). Public visitors can NEVER `get`, `list`, `update`, or `delete` any booking or customer profile. Verified signed-in customers may only `get` or `list` their OWN bookings (where `resource.data.customerUid == request.auth.uid` or `resource.data.contactEmail == request.auth.token.email`) and can never mutate or delete bookings directly.
3. **Public Booking Create Gate**: Unauthenticated or signed-in visitors may only `create` a document in `/bookings/{bookingId}` if:
   - `bookingId` matches `^[a-zA-Z0-9_\-]+$` and `<= 128` chars.
   - `status == 'new'` and `adminNotes == ''` (prevents spoofing confirmed bookings or internal mechanic notes).
   - Optional `customerUid` is only accepted when equal to `request.auth.uid` for an authenticated user.
   - Exact key allowlist (`hasAll` + `hasOnly`) with zero shadow fields.
   - Server timestamps enforced: `createdAt == request.time && updatedAt == request.time`.
   - Every string and array has explicit `.size()` bounds.
4. **Verified Admin Gate**: Admin privileges require `request.auth != null` AND `request.auth.token.email_verified == true` AND either a bootstrapped owner email (`ian@raincityscooter.com`, `iglenn@raincityscooter.com`, `lundonwolf@gmail.com`) or an existing `/admins/{uid}` document. Server-side admin API routes independently verify the Firebase ID token and admin email on the backend.
5. **Immutable Booking Fields**: On booking updates, `referenceId` and `createdAt` can never change; `updatedAt == request.time`.
6. **Customer Accounts (`/userAccounts/{uid}`)**: Strictly isolated to `uid == request.auth.uid` (verified email) or verified admins, with schema validation and server timestamps.
7. **Booking Updates & Messaging (`/bookings/{bookingId}/messages/{messageId}`)**: Messages are append-only (`update`/`delete` denied). Verified customers may only read messages matching their own email/UID and may only create `senderRole == 'customer'` and `messageType == 'chat'` messages on bookings they own (verified against parent booking). Only verified admins may post `admin` replies, `status_update`, or `confirmation_email` events.
8. **Public Catalog Read, Admin Write**: `siteSettings` and `services` are publicly readable so the website renders live pricing and business settings, and strictly writable only by verified admins with full schema validation.
9. **Strict Un-Overridable Single-Booking-Per-Timeslot Lock (`/bookingSlots/{slotId}`)**:
   - Every active dated booking (`status in ['pending', 'confirmed', 'ongoing', 'new', 'in_progress']`) MUST hold a unique canonical lock document at `/bookingSlots/{slotId}` where `slotId == bookingDate + '__' + preferredWindow.trim().lower().replace('[^a-z0-9]+', '-')`.
   - Public booking creates MUST include `bookingDate`, MUST NOT collide with an existing `/bookingSlots/{slotId}`, and MUST atomically create the matching `/bookingSlots/{slotId}` pointing to `bookingId` (`!exists(...)` + `getAfter(...)`).
   - Admin booking creates, imports, and reschedules are bound by the exact same atomic uniqueness rule — no override or bypass exists.
   - `/bookingSlots/{slotId}` stores zero PII (`slotId`, `bookingDate`, `preferredWindow`, `bookingId`, `createdAt`), is immutable (`allow update: if false`), and can ONLY be deleted when the owning booking is atomically deleted, cancelled, completed, or moved to a different timeslot.
10. **Error Code Database (`/errorCodes/{codeId}`)**: Published error code entries (`status == 'published'`) are publicly readable; drafts (`status == 'draft'`) and all `create`, `update`, and `delete` operations are strictly restricted to verified admins (`isAdmin()`), with strict key allowlists (`hasAll`/`hasOnly`), immutable `id` and `createdAt`, bounded arrays/strings, and server timestamps.
11. **Page View Counters (`/pageViews/{pageKey}`)**: PII-free counters for blog posts and code pages. Public creates must start at `views == 1` and `uniqueVisitors in [0, 1]` with `createdAt == request.time`; public updates are strictly limited to `+1` on `views` and `+0/+1` on `uniqueVisitors` with immutable `pageKey`/`kind`/`targetKey`/`createdAt` and `lastViewedAt == request.time`. Deletes are strictly admin-only.
12. **Saved Theme & Layout Presets (`/designPresets/{presetId}` & `siteSettings/main`)**: `siteSettings/main` validates `colorPalette` against the 42 allowlisted palettes (including `'ios-liquid-glass'`, `'skeuomorph-atelier'`, `'spotify-obsidian'`, `'notion-paper'`, `'switch-neon'`, and `'airbnb-rausch'`), optional `layoutArchitecture` (23 architectures including `'ios-glass'`, `'skeuomorph-leather'`, `'spotify-encore'`, `'notion-wiki'`, `'switch-console'`, and `'airbnb-concierge'`), and optional `activeDesignPresetId` (`^[a-zA-Z0-9_\-]+$`, `2..64` chars). Custom presets in `/designPresets/{presetId}` are PII-free, publicly readable for live theme switching, strictly writable/deletable only by verified admins (`isVerifiedUser() && ... && isAdmin()`), reserve all 23 built-in IDs from overwrite/deletion, enforce strict `hasAll`/`hasOnly` + `affectedKeys().hasOnly(...)` schema validation, immutable `id`, and `updatedAt == request.time`.

## 2. The "Dirty Dozen" Attack Payloads
1. Unauthenticated `get` on `/bookings/b1` -> DENIED (PII isolation).
2. Unauthenticated `list` on `/bookings` -> DENIED (PII scraping).
3. Non-admin authenticated `list` on `/customers` -> DENIED (PII isolation).
4. Spoofed admin email (`iglenn@raincityscooter.com` or `lundonwolf@gmail.com`) with `email_verified: false` -> DENIED (Email Spoofing Test).
5. Booking `create` with shadow field `isPaid: true` -> DENIED (Shadow Update / Create Test).
6. Booking `create` with `status: 'confirmed'` -> DENIED (State Shortcutting).
7. Booking `create` with `adminNotes: 'Free repair'` -> DENIED (System/Admin Field Protection).
8. Booking `create` with forged client `createdAt` != `request.time` -> DENIED (Temporal Integrity).
9. Booking `create` with oversized `bookingId` (>128 chars or invalid chars `../hack`) -> DENIED (Path Variable Hardening).
10. Booking `create` with `serviceIds` array length > 12 -> DENIED (Total Array Guarding).
11. Non-admin `update` on `/siteSettings/main` (attempting to set `hourlyRate: 0`) -> DENIED (RBAC).
12. Non-admin `create` on `/admins/attackerUid` (self-assigned admin privilege) -> DENIED (Privilege Escalation).
13. Customer posting `senderRole: 'admin'` or `messageType: 'confirmation_email'` in `/bookings/{id}/messages` -> DENIED (Role & Event Spoofing).
14. Customer accessing another customer's `/userAccounts/{otherUid}` -> DENIED (Account Isolation).
15. Second booking `create` (or admin reschedule `update`) targeting an already-occupied `(bookingDate, preferredWindow)` -> DENIED (Atomic Slot Uniqueness).
16. Public booking `create` omitting `bookingDate` or omitting the paired `/bookingSlots/{slotId}` lock write -> DENIED (Atomicity Guarantee).
17. Standalone `create` on `/bookingSlots/{slotId}` without a matching active booking, or `update` on `/bookingSlots/{slotId}`, or `delete` while the owning booking remains active in that slot -> DENIED (Lock Integrity).
18. Public or non-admin `get`/`list` of draft `/errorCodes/{codeId}` or non-admin write/delete on `/errorCodes/{codeId}` -> DENIED (Draft Isolation & Admin RBAC).
19. Public `create` on `/pageViews/post-test` with `views: 9999` or public `update` jumping `views` by `+100` or deleting `/pageViews/page-error-codes` -> DENIED (Counter Tampering Guard).
20. Admin `update` on `/siteSettings/main` with unknown `colorPalette: 'neon-hack'`, invalid `layoutArchitecture: 'grid-hack'`, or invalid `themeSchemaVersion: 999` -> DENIED (Schema Enum & Numeric Range Enforcement).
21. Non-admin `create`/`update`/`delete` on `/designPresets/my-theme` or admin attempting to overwrite built-in `/designPresets/silver-cockpit` or `/designPresets/reframe-hk` -> DENIED (Admin RBAC & Built-In Preset Reservation).
22. Admin `create` or `update` on `/designPresets/custom-1` with shadow field `isFeatured: true` or forged `updatedAt` != `request.time` -> DENIED (Shadow Key & Temporal Integrity Guard).

