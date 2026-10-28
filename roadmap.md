# Shona master refinement

## In-app fundi and rider communication request
- [x] Capture exact English/Kiswahili greetings, all communication modes with no additional customer fee, and nearest-available-rider choice.
- [ ] Approve the staged plan and proposed provider verification checklist.
- [ ] Implement participant-private human chat and role-scoped provider workspaces after plan approval.
- [x] Plan fundi onboarding, verification and booking dashboard; implementation waits for plan approval.
- [x] Plan rider onboarding, dispatch, post-booking communication and notifications; implementation waits for plan approval.
- [ ] Configure and verify background alerts and reliable voice/video; blocker: service setup and separate approval before any paid setup.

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
- [ ] Event-based app email delivery, consent and notification reliability. Blocker: until email sending is set up, new sign-ups cannot receive confirmation emails, and the backend rejects addresses that cannot receive mail.
- [x] Security review and authenticated end-to-end acceptance checks (auth flows driven in the live app; backend scan clean except the intentional public waitlist insert).

## Decisions and blockers
- No additional customer profiles; notification preferences and staff roles remain separate.
- Sender domain setup is required for app emails. Marketing sending needs a dedicated marketing service; built-in app email suppression cannot guarantee continued service emails after unsubscribe.
- Genuine provider contacts and operational verification requirements are needed before contact actions and activation can be verified.
- Approved for core implementation; domain-dependent app email sending is deferred at the user's request. Work must stay within available credits.