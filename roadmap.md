# Shona master refinement

## Connected order operations
- [x] Audit existing shared orders, provider actions, permissions and live updates; existing orders and both linked delivery tasks are reused.
- [x] Add validated collection, receipt, repair, dispatch and return stages with deduplicated actor-stamped history; installed transaction bodies passed the isolated test-order journey.
- [x] Connect private live notifications and order-specific provider controls, contacts, operational messaging and issue reporting; two open signed-in dashboards read saved messages, issues and resolution without refreshing, including reload readback. Temporary QA records and staff grant removed.
- [x] Connect operations oversight and simple customer progress; actual admin and provider pages checked on phone/laptop, customer denial and nonstaff admin denial verified.
- [ ] Verify the full live customer → fundi → rider → customer journey across their actual dashboards; blocker: no approved rider exists. Verification was not bypassed or fabricated; the complete database journey uses isolated test records with provider eligibility mocked, not real approvals or emails.

## Admin homepage entrance
- [x] Correct inconsistent Work with Shona cards and explicitly restore session identity; verified the owner's real admin account on /, /landing and /auth after refresh, dashboard navigation, sign-out and a real non-admin denial; 11 tests passed.
- [x] Add an authorised-admin-only card under Work with Shona, linking to the existing /admin without changing provider entrances or backend security.
- [x] Verify the owner's homepage-to-admin flow, return home, phone layout and sign-out protection; seven visibility rule tests passed.
- [x] Verify a signed-in non-admin cannot see the card or open /admin; the existing admin login receives denied visitors.

## Fundi chat preview
- [x] Allow Open chat for example tailors using the existing chat surface with a clearly labelled local preview; live approval checks remain unchanged.
- [x] Verified signed-in Open chat, English/Kiswahili, suggested questions, typed messages, call notice and return to repair review; zero server writes during preview, five rule tests passed and app validation clean.

## Email notifications
- [x] Diagnose: Gmail connected and working; no welcome email existed and no app email had ever been sent.
- [x] Verified in the inbox: sign-up verification, welcome (no repeat on second sign-in), fundi and rider application received, application needs changes.
- [x] Rehearsed (rolled back) a full booking journey: all 25 booking, delivery, support and approval emails queued once each.
- [ ] Sign-up verification/password-reset sender stays the built-in address; blocker: needs a domain the user owns.

## Provider application submission correction
- [x] Fix fundi and rider submission, explain missing location, and accept usual Kenyan phone formats; 10 tests passed.
- [x] Confirm the existing admin application queue and protected access; reuse /admin, open on fundi and rider applications, and add refresh without creating duplicate pages.
- [x] Verify signed-in submission and saved application readback for both dashboards, plus nonstaff admin denial; two explicitly labelled pending QA applications were saved, not approved.
- [ ] Verify authorized admin applicant review end-to-end; blocker: no staff/admin role exists and previous role elevation was declined.

## Provider dashboard access
- [x] Make separate fundi and rider entrances prominent on the public opening and account pages, and preserve their destination through sign-in; checked visible phone-sized entrances, signed-out redirects and signed-in application forms for both dashboards.

## Request Support correction
- [x] Restore order-specific support navigation and conditional evidence, optional explanation, review and real confirmation.
- [x] Strengthen idempotent saving, preserved evidence, staff investigation, completion and refund safeguards.
- [x] Associate recorded handovers and assigned parties; add future rider-entered condition and participant records without inventing history.
- [x] Test real customer saving/readback, concurrent retries, owner denial, staff denial, required-photo denial, damage photo persistence and offline failure recovery; 18 rule tests passed.
- [ ] Test authorized queue investigation, redo/refund approval and completion end-to-end; blocker: no authorized reviewer exists, and role elevation was previously declined.
- [ ] Test live provider handovers; blocker: no genuinely approved fundi or rider exists.
- [x] Verify one persisted notification event per submitted case; sending remains awaiting_email_setup.

## In-app fundi and rider communication request
- [x] Capture exact English/Kiswahili greetings, all communication modes with no additional customer fee, and nearest-available-rider choice.
- [x] Approve the staged plan and proposed provider verification checklist.
- [x] Implement participant-private human chat, bilingual prompts, consent-based photo sharing and role-scoped provider workspaces.
- [x] Implement fundi applications, staff-reviewed activation, enquiry/booking alerts and repair updates.
- [x] Implement rider applications, sequential proximity-ranked offers, acceptance/decline, audited pickup/return tasks and pending-only expiry scheduling.
- [x] Check signed-in dashboard rendering, mobile layouts, invalid provider phone rejection, signed-out denial, unowned-chat denial and 15 rule tests; current app validation clean.
- [ ] Verify real two-way provider chat, approval, booking and dispatch end-to-end; blocker: no real account-linked approved providers or authorized reviewer supplied. Do not fabricate approvals.
- [ ] Configure and verify background alerts; blocker: Firebase Cloud Messaging project/connection and supported-device permissions.
- [ ] Configure and verify reliable voice/video; blocker: calling-service account and separate approval before paid setup. No paid service activated.

## Current garment conversation request
- [x] Photo-first capture and account-saved ongoing Shona conversation.
- [x] Real multimodal replies and updated structured repair brief.
- [x] Optional verified-tailor WhatsApp/call and review-to-booking handoff. Live contact actions remain unavailable until verified tailor business numbers are supplied.
- [x] Integration, privacy and mobile acceptance checks. Real image analysis, follow-ups, corrections, reload, camera preview, gallery, review, booking and order readback tested; physical-device camera and external messaging cannot be verified here.

- [x] Inspect master brief, current data structures and email configuration.
- [x] Account-based access: email/password sign-up and sign-in, Google and Lovable sign-in buttons, password show/hide, sign-out control, session-gated screens and server-side auth checks.
- [ ] Final onboarding Repair / Alteration selection.
- [x] Durable customer-owned orders and private garment images.
- [x] Guided garment capture, AI photo check and tailor contact button (blocker: real tailor phone numbers).
- [x] Durable support requests and audited admin-approved resolutions.
- [x] Staff-only operations and real-record analytics; provider onboarding remains open.
- [x] Event-based app email delivery from shonahello6@gmail.com: welcome, booking, status, delivery, support, fundi and rider emails queued by real events, deduplicated and logged.
- [x] Security review and authenticated end-to-end acceptance checks (auth flows driven in the live app; backend scan clean except the intentional public waitlist insert).

## Decisions and blockers
- No additional customer profiles; notification preferences and staff roles remain separate.
- Sender domain setup is required for app emails. Marketing sending needs a dedicated marketing service; built-in app email suppression cannot guarantee continued service emails after unsubscribe.
- Genuine provider contacts and operational verification requirements are needed before contact actions and activation can be verified.
- Approved for core implementation; domain-dependent app email sending is deferred at the user's request. Work must stay within available credits.
## Central admin dashboard
- [x] Separate admin sign-in (/admin-login); non-admins are signed out and denied. Admin role granted to the owner's chosen email.
- [x] Customers, fundi and boda boda (pending/approved/rejected filters), orders & operations with live refresh, impact & value analytics.
- [x] Rejecting or suspending a provider removes their provider access.
- [ ] Brand recovery capture method: built as admin-entered per order; awaiting user's confirmation.

## Sequential order references
- [x] Inspect existing random IDs and preserve the six legacy references.
- [x] Apply private database counter and immutable references for new bookings.
- [x] Update customer, fundi, rider, admin, chat, support and email displays.
- [x] Test installed numbering trigger on temporary records: 001/002/003, concurrent creation requests, cancellation/deletion non-reuse, rollback, immutable references and permissions; real signed-in QA booking 001 confirmed, tracked after reload and read in admin; booking email sent with reference 001.
- [ ] Verify references in live fundi and rider workspaces; blocker: no approved real providers or assigned delivery tasks.
