# OAU Connect Frontend Integration Roadmap

This roadmap records prototype data and integration work still outstanding after the authentication and route-protection batch. It is based on the frontend source and the backend route registrations inspected for this batch. The frontend remains the only repository changed.

## Current batch

- Authentication operations use the shared session adapter and AuthProvider.
- Root and protected-route decisions use the authenticated backend role, wait for session restoration, and keep protected content hidden when restoration is temporarily unavailable.
- Students land at `/`; tutors land at `/tutor/dashboard`. First-time unauthenticated visitors see `/intro`, while returning visitors see `/welcome`.
- The only new persisted navigation value is the non-sensitive intro-completion flag in `src/auth/intro-state.js`.
- Reusable skeleton, error, empty-state and motion primitives are in `src/components/AsyncState.jsx`, `src/components/AsyncState.css` and `src/styles/motion.css`.
- Prototype bookings and tutor data are scoped to the authenticated backend user ID through `src/utils/scopedStorage.js`; old unscoped values are ignored, not migrated or deleted.
- The legacy account helper no longer supplies demo identities or creates guest profiles. The tutor roster no longer seeds demo student/check-in records.

## Remaining prototype data and replacement plan

| Area | Remaining frontend source | Current dependency | Replacement plan |
| --- | --- | --- | --- |
| Tutorial catalogue and discovery | `src/data/tutorials.js`, `src/pages/Tutorials.jsx`, `src/pages/Home.jsx` | Hardcoded tutor/tutorial cards, images, dates, prices, seat counts, course filters, recommendations and counts | Batch 3: use authenticated `GET /tutorials` and `GET /tutorials/:id`; render actual availability and schedule-derived counts. Remove the local catalogue as production truth. |
| Calendar and weekly schedule | `src/pages/Home.jsx`, `src/pages/Tutorials.jsx`, `src/pages/Week.jsx`, `src/utils/bookings.js` | Fixed dates and localStorage-backed simulated bookings/schedules | Batch 3: generate dates in `Africa/Lagos`, handle month/year boundaries, and use backend schedules/enrolment state. Preserve old local bookings without treating them as server enrolments. |
| Tutorial creation and tutor dashboard | `src/pages/tutor/CreateTutorial.jsx`, `src/pages/tutor/TutorPages.jsx`, `src/pages/tutor/TutorFinish.jsx`, `src/pages/tutor/tutorStorage.js` | Locally stored drafts, course lists, prices, posts/check-ins, earnings, participant and waiting-student statistics, and placeholder reminders | Integrate the verified tutor tutorial list/create/update/publish/close routes. Confirm each request/response contract and ownership rules before removing local sources. Derive statistics only from supported backend data. |
| Enrolment, payment and digital pass | `src/utils/bookings.js`, `src/pages/PaymentStatus.jsx`, `src/pages/Payment.jsx`, `src/pages/Pass.jsx`, `src/pages/LivePass.jsx`, `src/pages/DesktopPass.jsx` | Simulated bookings/payment outcomes and prototype pass state; `PaymentStatus.jsx` includes a development simulation path | Separate integration batch: use only verified enrolment, payment and pass contracts. The inspected payment router exposes authenticated student `GET /payments/:reference/status`; no checkout initiation contract was verified. Remove simulation only when the corresponding authoritative API is available. |
| Attendance and participant management | `src/pages/tutor/participantData.js`, `src/pages/tutor/Participants.jsx`, tutor scanner/manual-check-in pages | Per-tutor local roster overrides, notes and check-ins remain prototype-only; the demo roster and preseeded check-ins were removed | Integrate after verifying request/response schemas and role/ownership checks for the backend check-in routes. Keep empty states until real data is available; do not copy prototype records into real accounts. |
| Campus news | `src/pages/Home.jsx`, `src/pages/PostDetail.jsx`, tutor news UI | Static campus announcements and a prototype detail/action view | Add `/news` using the verified authenticated student `GET /news` feed, which is the backend entry point for audience-targeted content. Tutor/admin publishing uses `POST /news`. A dedicated news-detail route was not verified; confirm whether feed items contain all detail content before implementing detail navigation. |
| Notifications | `src/pages/Auth.jsx` notification setup and existing notification/bell UI | Prototype preferences, reminders and nonfunctional navigation/actions | Add `/notifications`, `/settings/notifications` only after a persisted inbox/preferences API is agreed. Backend `GET /me/reminders` exists for students, but it is not evidence of an inbox or preference-management contract. Make the notification bell navigate to the inbox when that page is implemented. |
| Login and Security settings | `src/pages/Auth.jsx`, account/settings UI | Password-recovery placeholder and local account-era flows | Add `/settings/security` only after verified password/email-change contracts, identity verification requirements and session-revocation behavior are provided. No such routes were verified in the inspected auth/profile route modules. |
| Onboarding catalogues/profile fields | `src/pages/Auth.jsx` | Hardcoded faculty, department, level and course options; tutor department/course/photo inputs; illustrative tutorial/payment/attendance/notification previews | Keep only fields supported by `PATCH /me/profile`; do not imply unsupported fields were saved. Agree a canonical catalogue source if these lists must be institutionally accurate. Preserve clearly illustrative artwork and preview content as design assets, not as real account or campus data. |
| Prototype actions | `src/pages/PostDetail.jsx`, `src/pages/tutor/Participants.jsx`, `src/pages/tutor/TutorFinish.jsx`, `src/pages/Auth.jsx` | Example worksheet action alerts, local-only participant changes/reminder previews, local tutor settings and browser notification permission UI | Convert actions only when their backend contract and persisted behavior are verified. Until then keep them clearly labeled as unavailable/prototype behavior; do not report local updates as backend success. |
| Legacy account/session storage | `src/utils/account.js` | Old local account records and role pointers remain in browser storage but are no longer used as authenticated identity; lookup requires an exact backend user ID and has no demo/guest fallback | Keep old browser data untouched. Remove the legacy helper and keys only after confirming no external consumers depend on them. Never bulk-delete localStorage. |
| Introductory experience | `src/auth/intro-state.js`, `src/pages/Home.jsx` | Intro completion is the only persistent navigation flag; home-greeting dismissal is session-only and keyed by backend user ID | Keep the intro flag as the only persisted navigation decision. |

### Remaining browser storage references

The source search found the following storage-backed areas; they are not authentication tokens:

- `src/auth/intro-state.js`: intro-completion flag.
- `src/pages/Home.jsx`: session-only `oc-home-welcome:<backend-user-id>` greeting state.
- `src/utils/bookings.js`: per-user local booking prototypes.
- `src/pages/tutor/CreateTutorial.jsx`, `src/pages/tutor/TutorPages.jsx`, `src/pages/tutor/TutorFinish.jsx`, `src/pages/tutor/Participants.jsx` and `src/pages/tutor/tutorStorage.js`: per-tutor prototype values (drafts, courses, prices, roster overrides, notes and check-ins).
- `src/utils/account.js`: legacy local account records remain stored, but are not used by current authenticated flows and cannot be returned without a matching backend user ID.

Old unscoped booking/tutor keys are ignored and left untouched. No access or refresh token is stored in browser storage.

No access or refresh token should be added to localStorage or sessionStorage.

## Verified backend capability and gaps

The inspected backend route registrations provide:

- Tutorials: authenticated `GET /tutorials` and `GET /tutorials/:id` for students and tutors; tutor-only create, update, publish, close and `GET /tutor/tutorials`.
- News: authenticated student `GET /news`; tutor/admin `POST /news`.
- Profile: authenticated `GET /me` and `PATCH /me/profile`.
- Payments: authenticated student `GET /payments/:reference/status`.
- Check-in: student `GET /me/timetable`, `/me/id` and `/me/reminders`; tutor `POST /checkin` and `/checkin/manual`.

The inspected route registrations did not provide a verified student enrolment/checkout endpoint, notification inbox or preference endpoints, or password/email-change endpoints. Verify any newer backend changes before starting their corresponding frontend batches. Do not treat the routes above as proof of a particular JSON shape; consult their validation, controller and service contracts when implementing.

## Ordered next batches

1. **Batch 3 — Tutorials and calendar:** verify full tutorial contracts; replace tutorial catalogue, fixed dates and simulated availability with backend data; add content-matched skeletons, retryable errors and meaningful empty states; test timezone and month/year boundaries.
2. **Enrolment and payment:** agree the missing enrolment/checkout contract and verify Novac lifecycle/status semantics; integrate pass/payment only against authoritative responses; remove payment simulation after real flow is covered.
3. **Attendance:** verify QR/manual check-in contracts and authorization, then replace local rosters/check-ins and fake attendance states with backend data.
4. **Campus news:** implement `/news` from the targeted feed and confirm whether a detail endpoint or complete feed payload is available.
5. **Notifications:** request backend inbox, read/unread and persisted preference contracts; then add inbox and notification settings pages and connect the bell.
6. **Login and Security:** request verified email/password update, reauthentication, recovery and session-revocation contracts before implementing account-security actions.
7. **Prototype retirement:** remove remaining local account, booking and tutor-state sources only after consumer migration and regression tests; preserve unrelated PWA behavior and users' existing browser data.

## Cross-cutting acceptance checks

- Keep the backend authoritative for identity, roles, enrolments, payments, schedules and attendance.
- Preserve mobile/desktop Figma layouts and PWA behavior; use the existing design tokens and no artificial loading delays.
- Keep sensitive API responses out of indiscriminate service-worker caching.
- Verify loading, success, empty and error/retry states for each asynchronous feature.
- Add focused tests for API contracts, role access, persistence boundaries and timezone/date transitions; report only checks actually run.
- Do not apply database migrations, remove browser data, or modify backend contracts without explicit approval.
