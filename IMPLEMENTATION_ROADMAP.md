# OAU Connect Frontend Integration Roadmap

This roadmap records prototype data and integration work still outstanding after Batch 3. It is based on the frontend source and backend contracts inspected for the batch.

## Current batch

- Authentication operations use the shared session adapter and AuthProvider.
- Root and protected-route decisions use the authenticated backend role, wait for session restoration, and keep protected content hidden when restoration is temporarily unavailable.
- Students land at `/`; tutors land at `/tutor/dashboard`. First-time unauthenticated visitors see `/intro`, while returning visitors see `/welcome`.
- The only new persisted navigation value is the non-sensitive intro-completion flag in `src/auth/intro-state.js`.
- Reusable skeleton, error, empty-state and motion primitives are in `src/components/AsyncState.jsx`, `src/components/AsyncState.css` and `src/styles/motion.css`.
- Prototype bookings and tutor data are scoped to the authenticated backend user ID through `src/utils/scopedStorage.js`; old unscoped values are ignored, not migrated or deleted.
- The legacy account helper no longer supplies demo identities or creates guest profiles. The tutor roster no longer seeds demo student/check-in records.
- Batch 3 connects student tutorial discovery, details, tutor profiles, enrolment status, Home and Week schedules to the backend. Dates are generated in the `Africa/Lagos` timezone; no tutorial catalogue or calendar dates are fabricated.
- Tutorial data uses `src/services/tutorials.js`; reusable resource lifecycles and tutorial skeletons use `src/hooks/useAsyncResource.js` and `src/components/AsyncState.jsx`.
- Joining calls the existing enrolment endpoint and uses only its validated checkout URL. Payment confirmation remains server-authoritative and out of scope.
- Batch 3C replaces tutor tutorial mock records and the minimal popup with a responsive management sheet/modal backed by `GET /tutor/tutorials`, `POST /tutorials`, `PATCH /tutorials/:id`, `POST /tutorials/:id/publish` and `POST /tutorials/:id/close`.
- The management page uses real status, schedule, venue, price and capacity. Published active-enrolment counts come from `GET /tutorials`; counts for drafts/closed tutorials remain unavailable from current contracts and are labelled as such. The backend has no delete-draft endpoint.
- Closing only changes tutorial status; it does not revoke existing paid access. Participant records, analytics and check-in actions are explicitly unavailable until their APIs are integrated.
- Tutor dashboard revenue and unsupported metric samples have been removed. Only the live-tutorial count is currently backed by the tutor tutorial list; active unique students, attendance rate and tutor published-post counts remain unavailable.
- Circular icon actions use `src/components/IconButton.jsx` and shared sizing, focus, motion and reduced-motion styles in `src/components/IconButton.css`.
- Batch 3F restores the tutor dashboard, My Tutorials and scanner visual structure from the local mobile and desktop Figma exports while keeping revenue, attendance, participant and unsupported news metrics unavailable rather than fabricated. The tutorial management modal/sheet uses a sticky action footer and circular close control.
- Batch 4A adds tutor payout settings through the self-scoped `GET`/`POST /tutor/payout-account` contract. The account number is masked on reads; ownership verification and a bank catalogue are not supported, and the UI does not claim either. Paid tutorial publishing remains backend-gated on saved bank details, with a return link preserving the tutorial ID.
- Novac mock mode is rejected in production. Payment splitting requires explicit fee approval; the provisional `PLATFORM_FEE_PERCENT` is not applied unless `PLATFORM_FEE_APPROVED=true`. Keep `SPLIT_ENABLED=false` until business approval and official Novac contract verification.
- Batch 4B connects paid checkout to `POST /tutorials/:id/enrol` and payment status to `GET /payments/:reference/status`. The handoff displays the backend-generated reference and amount before the student explicitly continues to the provider; redirecting from Novac is never treated as proof of payment.
- Free tutorial enrolment is activated directly by the backend and bypasses checkout. Paid reservations expire after 15 minutes; the backend serializes capacity checks, reuses valid checkouts, and sends late, mismatched or over-capacity verified payments to `reconciliation_required` instead of granting access.
- Payment statuses include expired reservations and reconciliation-required payments. Webhook payload duplicates are deduplicated by a canonical payload hash; payment ownership remains student-scoped.
- The exact earlier tutorial validation failure was not reproduced: the captured draft update and new free-draft request matched the backend schema and succeeded. Backend validation responses now include field paths/messages for frontend form feedback. Paid creation/publication and student discovery/calendar verification remain unverified.
- Payment reconciliation currently has no verified refund or automated resolution capability for late or mismatched provider successes. Keep such payments out of active enrolments and resolve them operationally until a provider-supported resolution contract exists.
- Batch 4B.1 uses Novac's documented hosted-return contract: the backend sends `redirectUrl` to `/payment/status?reference=...`; frontend handling ignores the provider's optional `status` query and verifies the reference using the authenticated status API. Login's protected-route return state preserves the complete path and search string.
- Students can request a fresh server verification through the existing `GET /payments/:reference/status?recheck=true` endpoint. The owner check occurs before provider verification. Automatic status polling is bounded and cancellable with backoff; repeated automatic verification is throttled, while manual rechecks do not start a new charge.
- Novac `verification_pending` is treated as pending. The UI requires both a verified successful payment and active enrolment before showing confirmed access. A successful response without active access remains an unresolved state; expired local seat holds with a provider-pending result stay unresolved and block another checkout.
- Existing initiated/pending payments are not replaced with new checkout attempts. Checkout URLs must match the configured mock/real client mode; a stale `mock.novacpayment.local` URL cannot be returned when mock mode is disabled. Ambiguous provider initialization preserves the payment reference and reservation for recheck instead of marking it failed, returns the reference in structured error details, and links directly to status recovery instead of offering a duplicate retry.
- Payment screens reuse the already-loaded tutorial data on the normal navigation path, avoiding duplicate tutorial-detail fetches. The API only performs automatic provider verification when due and throttles repeated checks; no artificial delay was added.
- The payment status/result designs were checked against `design-reference/mobile/S06 Novac handoff.png`, `S07 Checking your payment.png`, `S08 Youre in.png`, `S09 Payment failed.png`, `S10 Payment pending.png`, `S11 Timed out.png` and `design-reference/desktop/D04 Checking payment.png`. No payment illustrations or brand assets were replaced.
- The Batch 4B reservation/reconciliation migration was reported as applied in the integration update; Batch 4B.1 adds no migration. No provider transaction was initiated during this batch.

## Remaining prototype data and replacement plan

| Area | Remaining frontend source | Current dependency | Replacement plan |
| --- | --- | --- | --- |
| Tutor dashboard analytics and revenue | `src/pages/tutor/TutorPages.jsx`, `src/pages/tutor/TutorDashboard.css` | Revenue chart, unique active-student count, attendance rate and published-post count are not provided by current tutor endpoints | Payment batch: add revenue history only after verified payment/payout data is available. Analytics work must provide authoritative aggregates for active unique students, attendance rate, published tutorials and tutor posts; show unavailable states until then. |
| Participant management and check-in | `src/pages/tutor/TutorPages.jsx`, `src/pages/tutor/TutorFinish.jsx` | No tutor-owned participant listing or analytics API is available. Existing check-in routes are not yet wired to verified UI flows. | Attendance batch: verify student roster, access/payment state and check-in contracts before showing participants or performing check-ins. Add attendance-rate analytics only from persisted records. Scholarship granting and manual payment approval are not intended flows. |
| Enrolment, payment and digital pass | `src/utils/bookings.js`, `src/pages/PaymentStatus.jsx`, `src/pages/Payment.jsx`, `src/pages/Pass.jsx`, `src/pages/LivePass.jsx`, `src/pages/DesktopPass.jsx` | Checkout and payment status use authenticated backend APIs; the legacy booking helper and pass prototypes still require migration | Batches 4B/4B.1 integrate server-calculated checkout, verified return handling, bounded status recovery and free enrolment. Continue by integrating the digital pass only from active backend enrolment state; never use local booking/payment success as authority. |
| Tutor payout settings | `src/pages/tutor/PayoutSettings.jsx`, `src/services/payout.js` | Backend stores account details but has no bank-list or account-name verification contract; splitting is disabled | Add a verified provider bank catalogue and account-resolution contract only after Novac documents confirm support. Until then capture bank code manually and label saved details unverified. |
| Campus news and tutor posts | `src/pages/Home.jsx`, `src/pages/PostDetail.jsx`, tutor news UI | Static campus announcements and local-only tutor post composition/listing | News batch: redesign the campus feed, use audience-targeted student `GET /news`, and confirm detail payload support. Tutor/admin `POST /news` exists, but an owned-published-post listing/count contract is required before showing tutor post metrics. |
| Notifications | `src/pages/Auth.jsx` notification setup and existing notification/bell UI | Prototype preferences, reminders and nonfunctional navigation/actions | Add `/notifications`, `/settings/notifications` only after a persisted inbox/preferences API is agreed. Backend `GET /me/reminders` exists for students, but it is not evidence of an inbox or preference-management contract. Make the notification bell navigate to the inbox when that page is implemented. |
| Login and Security settings | `src/pages/Auth.jsx`, account/settings UI | Password-recovery placeholder and local account-era flows | Add `/settings/security` only after verified password/email-change contracts, identity verification requirements and session-revocation behavior are provided. No such routes were verified in the inspected auth/profile route modules. |
| Onboarding catalogues/profile fields | `src/pages/Auth.jsx` | Hardcoded faculty, department, level and course options; tutor department/course/photo inputs; illustrative tutorial/payment/attendance/notification previews | Keep only fields supported by `PATCH /me/profile`; do not imply unsupported fields were saved. Agree a canonical catalogue source if these lists must be institutionally accurate. Preserve clearly illustrative artwork and preview content as design assets, not as real account or campus data. |
| Prototype actions | `src/pages/PostDetail.jsx`, `src/pages/tutor/TutorFinish.jsx`, `src/pages/Auth.jsx` | Example worksheet action alerts, local tutor news/profile preferences and browser notification permission UI | Convert actions only when their backend contract and persisted behavior are verified. Until then keep them clearly labeled as unavailable/prototype behavior; do not report local updates as backend success. |
| Legacy account/session storage | `src/utils/account.js` | Old local account records and role pointers remain in browser storage but are no longer used as authenticated identity; lookup requires an exact backend user ID and has no demo/guest fallback | Keep old browser data untouched. Remove the legacy helper and keys only after confirming no external consumers depend on them. Never bulk-delete localStorage. |
| Introductory experience | `src/auth/intro-state.js`, `src/pages/Home.jsx` | Intro completion is the only persistent navigation flag; home-greeting dismissal is session-only and keyed by backend user ID | Keep the intro flag as the only persisted navigation decision. |

### Remaining browser storage references

The source search found the following storage-backed areas; they are not authentication tokens:

- `src/auth/intro-state.js`: intro-completion flag.
- `src/pages/Home.jsx`: session-only `oc-home-welcome:<backend-user-id>` greeting state.
- `src/utils/bookings.js`: per-user local booking prototypes.
- `src/pages/tutor/TutorFinish.jsx` and `src/pages/tutor/tutorStorage.js`: local tutor news drafts/posts and custom course choices remain prototype-only.
- `src/pages/tutor/PayoutSettings.jsx`: payout details are loaded and saved through the tutor-owned backend routes; the page does not persist sensitive account details in browser storage.
- `src/utils/account.js`: legacy local account records remain stored, but are not used by current authenticated flows and cannot be returned without a matching backend user ID.

Old unscoped booking/tutor keys are ignored and left untouched. No access or refresh token is stored in browser storage.

No access or refresh token should be added to localStorage or sessionStorage.

## Verified backend capability and gaps

The backend contracts used or verified for Batch 3 provide:

- Tutorials: authenticated student/tutor `GET /tutorials` and `GET /tutorials/:id`; `GET /tutors/:id` for public tutor profile fields and published tutorials; tutor-only `GET /tutor/tutorials`, create, update, publish and close.
- Tutor tutorial management has no delete endpoint. `GET /tutor/tutorials` does not return enrolment counts; published counts are available via the published student/tutor listing. Closed and draft counts are not exposed by the inspected contracts.
- Enrolment/timetable: student `POST /tutorials/:id/enrol` returns a directly activated free enrolment or a paid checkout with backend-generated reference, amount, NGN currency, checkout URL and reservation expiry; `GET /me/timetable` returns active schedules. Tutorial responses include schedule slots, capacity/remaining seats and the requesting student's enrolment status.
- News: authenticated student `GET /news`; tutor/admin `POST /news`.
- Profile: authenticated `GET /me` and `PATCH /me/profile`.
- Payments: authenticated student `GET /payments/:reference/status`; optional `recheck=true` asks the same owner-scoped endpoint to re-verify an unresolved provider transaction.
- Check-in: student `GET /me/timetable`, `/me/id` and `/me/reminders`; tutor `POST /checkin` and `/checkin/manual`.

No dedicated notification inbox/preferences or password/email-change endpoint was verified. Re-check source contracts before those batches; do not infer request/response shapes from route names.

Paid capacity counts active enrolments and unexpired initiated/pending reservations. Tutorial row locks serialize checkout reservations and successful-payment capacity checks. Expired and unresolved payments do not activate access; `reconciliation_required` cases need a documented operational resolution path.

## Ordered next batches

1. **Batch 4B follow-up — Provider operations and reporting:** keep real credentials in test mode and continue honoring the verified Novac callback/status contracts. Define supported refund/reconciliation operations and add revenue charts only from verified payment/payout history. Never treat checkout redirect as successful payment.
2. **Attendance and participants:** verify QR/manual check-in and tutor-owned roster contracts, then add real participant management and attendance metrics. Do not add scholarships or manual payment approval.
3. **Campus news redesign:** implement `/news` from the audience-targeted feed, confirm detail support, and request a tutor-owned post listing before displaying published-post analytics.
4. **Notifications:** request backend inbox, read/unread and persisted preference contracts; then add inbox and notification settings pages and connect the bell.
5. **Login and Security:** request verified email/password update, reauthentication, recovery and session-revocation contracts before implementing account-security actions.
6. **Prototype retirement:** remove remaining local account, booking and tutor-news sources only after consumer migration and regression tests; preserve unrelated PWA behavior and users' existing browser data.

## Cross-cutting acceptance checks

- Keep the backend authoritative for identity, roles, enrolments, payments, schedules and attendance.
- Preserve mobile/desktop Figma layouts and PWA behavior; use the existing design tokens and no artificial loading delays.
- Keep sensitive API responses out of indiscriminate service-worker caching.
- Verify loading, success, empty and error/retry states for each asynchronous feature.
- Add focused tests for API contracts, role access, persistence boundaries and timezone/date transitions; report only checks actually run.
- Do not apply database migrations, remove browser data, or modify backend contracts without explicit approval.
