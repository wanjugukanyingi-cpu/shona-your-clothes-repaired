# Shona in-app chat, fundi and boda boda workspaces

## Goal and agreed choices
Keep customer–provider communication inside Shona, without requiring Facebook or WhatsApp. Preserve the existing branding, garment photos, Shona AI advice, prices, booking and order tracking.

- Customers choose **English** or **Kiswahili**.
- English greeting: **Hello, can I speak to a tailor please**
- Kiswahili greeting: **Sasa, nataka kuongea na fundi.**
- Include text chat, voice and video. **No additional Shona communication fee for customers.** Their usual internet/data costs still apply; Shona must cover any calling-service costs.
- Offer delivery to the **nearest approved available rider**, not every rider at once.
- Build in stages; stop before any required paid connection or expansion. Approval of this plan is not approval of a paid service.

## 1. Provider onboarding and approval
Create separate fundi and rider application screens and account-linked workspaces. Collect name, phone, location/service area and optional email. Fundis also supply shop details and repair skills; riders supply relevant motorcycle and licence details.

Applications remain pending until authorized Shona staff complete and record the required checks. Applicants can correct their details and see their application status but cannot approve themselves. Approved providers can set available/unavailable; suspended or incomplete providers cannot receive new jobs.

Replace sample tailor listings with genuinely approved fundis. Existing sample names and badges must not stand in for onboarded providers. Show an honest no-provider state where necessary.

### Suggested verification checklist — for your approval
- **Both:** identity reviewed by authorized staff, phone ownership checked, service area confirmed, agreement to conduct/privacy terms.
- **Fundi:** shop/location confirmed, garment repair skills reviewed, sample work or references checked.
- **Rider:** appropriate valid driving licence, motorcycle registration/authority to use it, suitable insurance, helmet and safe transport equipment, ability to keep garments clean and protected.
- Store minimum necessary verification results and expiry dates; restrict any evidence documents to authorized reviewers. Do not claim government verification from an uploaded photo.
- Finalize the checklist against Kenyan official guidance and insurer requirements before operational activation; these are proposed platform checks, not a complete legal compliance certification.

## 2. Customer–fundi chat before booking
At the existing tailor step, open an account-saved chat with the selected approved fundi. Keep this human conversation separate from the customer's ongoing Shona AI garment conversation.

- Show a language selector, the exact greeting and short suggested questions.
- English options: **Are you available?**, **Have you understood?**, **Can we chat?**, **Can we video call?**
- Proposed Kiswahili equivalents: **Uko available?**, **Umeelewa?**, **Tunaweza kuongea?**, **Tunaweza kuongea kwa video?**
- Let customers type freely. Tapping a suggestion sends a real message; it does not manufacture an answer or start a call without consent.
- On starting contact, ask permission to share the relevant garment photo and repair brief. Do not expose the customer's entire AI history or other garments.
- The fundi receives one new-enquiry alert; later messages update that thread rather than creating duplicate enquiry alerts.
- Show unread messages, sending/failed states and retry, plus real read state where recorded.
- Keep **Continue booking** visible. Chatting, asking about availability or accepting a call never creates a booking or changes prices.
- Attach the enquiry to the confirmed order through the existing booking flow, preserving the discussion and repair instructions.

## 3. Fundi dashboard
Provide **Enquiries**, **Bookings**, **Messages** and **Availability** views.

Fundis see enquiries addressed to them and their own accepted bookings, including the shared garment photos and repair instructions. An enquiry is clearly different from a confirmed booking. Record acceptance/decline and authorized repair progress updates, notifying the customer without invented completion claims.

Collect the customer's preferred name for an enquiry; reveal their booking phone only to an assigned provider for a legitimate service need. Keep exact pickup addresses out of prebooking enquiries and unrelated provider views. In-app calls do not require exposing personal numbers.

## 4. Rider dashboard and dispatch
Provide **Job offers**, **Current job**, **Messages** and **Availability** views.

After a booking is durably saved, create a pickup delivery task. Rank approved, available riders using recent location and pickup distance. Explain location use and show whether location information is current; distance alone is not a promised arrival time.

- Offer to one eligible rider at a time, with a visible response deadline.
- An accepted offer assigns that rider atomically; declining or an expired offer advances to the next eligible rider.
- If no eligible rider is available, show **Awaiting rider** and let authorized staff assign or reassign. Never invent an assignment.
- Show only necessary area/job information in an offer. After acceptance, reveal the required pickup details and customer contact information.
- Enable customer–rider chat and calls from the order tracking page after assignment.
- Record pickup/handover and delivery confirmation through allowed, audited status changes.
- Create a separate return-delivery task when the garment is ready; it may be accepted by a different rider.
- Handle cancellation and reassignment by removing former riders' access to active customer details and communications.

Uber's public guidance describes matching using proximity and delivery-time factors, not a universal first-click-wins rule. This plan defines Shona's own simpler, explainable dispatch policy; it does not reproduce Uber's undisclosed algorithm.

## 5. Notifications, voice and video
**In-app alerts:** live message updates, persistent unread badges and enquiry/job alerts while the app is open. A saved alert is not proof it was seen.

**Background phone alerts:** connect web push through a supported service, register permitted devices and implement durable send/retry handling. Permission and browser support vary; some iPhones need Shona added to the Home Screen. Do not promise ringing or alerts on every closed browser. Do not rely on deferred email delivery as a fallback.

**Voice/video:** use a proven human-calling service with relay support rather than the Shona AI voice feature. Only conversation participants may initiate or join. Include accept/decline, mute, camera toggle, end call, missed/unavailable/permission-denied states and cleanup. No recording by default. A “Can we video call?” chat prompt remains a request, not a working call feature until calling is connected and verified.

Before paid calling setup, show the chosen service's actual charges and obtain the owner's approval. If setup is not approved, report voice/video as blocked; do not silently replace calls with a decorative button or claim the whole scope is complete.

## Technical approach
- Reuse TanStack Start, Lovable Cloud and the existing authenticated customer layout. Add provider screens under authenticated routing, with server-enforced applicant/fundi/rider permissions; do not grant providers staff privileges.
- Reuse provider applications with additive account ownership and approval fields. Store roles separately, assigned only through authorized approval.
- Add participant-scoped conversations/messages, enquiry-to-order links, delivery tasks/offers, status audit records and durable notification events. Apply explicit grants and RLS to every new public table.
- Use authenticated server functions and transactional booking/offer acceptance; wrap guarded calls with the existing `unwrapClient` convention.
- Persist message IDs and deduplicate notifications/retries. Realtime subscriptions supplement durable reads and are cleaned up on unmount.
- Keep images private. Validate participant access before issuing short-lived photo links; add legitimate provider read paths without making the image bucket public.
- Dispatch expiry/retry needs an invoked durable scheduler, not browser timers or worker memory. Define provider availability separately from whether they happen to have a dashboard open.
- Restrict contact details, precise locations and verification evidence by relationship and purpose. Add conversation reporting and authorized support review with audit records.
- Keep customer names needed for enquiries in enquiry records; do not introduce a general customer-profile feature.

## Acceptance checks
Test real customer/fundi/rider sessions: application submission and approval, exact language greetings, shared photo permissions, two-way chat and reload, new-enquiry deduplication, continue-booking and order readback, nearest eligible rider selection, accept/decline/expiry, competing accepts, pickup/return tasks, reassignment privacy and allowed tracking updates.

Test signed-out access, cross-customer/provider isolation, unapproved-provider denial and no additional customer communication fee. Test background push and audible/video calls on supported devices and restrictive networks after services are configured; report anything unverified rather than promising delivery.

## Outstanding setup
- Approve the suggested provider checklist and supply real provider applicants and authorized reviewers.
- New account confirmation remains blocked by the existing deferred email setup; do not bypass it by auto-confirming accounts. Resolve account onboarding before operational launch.
- Background alerts and reliable voice/video require service configuration and real-device testing. Any paid setup requires separate owner approval.

## Research references
- [Uber merchant order alerts](https://help.uber.com/en/merchants-and-restaurants/article/what-happens-when-an-order-comes-in?nodeId=40e41b78-72ba-4b48-9a9a-818217902abf)
- [Uber delivery matching explanation — market-specific](https://www.uber.com/au/en/blog/introducing-trip-radar/)
- [Browser push requirements](https://developer.mozilla.org/en-US/docs/Web/API/Push_API)
- [iPhone Home Screen web push](https://webkit.org/blog/13966/webkit-features-in-safari-16-4/)
- [Browser voice/video setup](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Signaling_and_video_calling)