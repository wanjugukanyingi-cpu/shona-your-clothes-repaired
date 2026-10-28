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
- **Fundi:** operating location, applicable county business permission, sample repair work, capacity and garment-custody arrangements checked. Do not require an invented national tailoring licence or a retail shop for every applicant.
- **Rider:** appropriate valid driving licence, registered motorcycle/plate, lawful use authority, current third-party insurance confirmed suitable for paid delivery, helmet and reflective jacket; safe, clean garment carriage checked.
- Store minimum necessary verification results and expiry dates; restrict any evidence documents to authorized reviewers. Do not claim government verification from an uploaded photo.
- Separate legal eligibility from Shona quality checks. Confirm current county requirements, NTSA commercial-delivery entitlement and insurer coverage before activation; do not hard-code an unverified licence class or claim complete legal certification.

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

Fundis see their own enquiries, assigned bookings, shared photos and instructions. Distinguish enquiries from confirmed bookings; record acceptance/decline and authorized repair updates.

Use the customer's preferred name in enquiries; reveal booking phone/address only when needed by an assigned provider. In-app calls need not expose personal numbers.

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

This is Shona's own explainable matching policy, not a reproduction of Uber's undisclosed algorithm.

## 5. Notifications, voice and video
**In-app alerts:** live message updates, persistent unread badges and enquiry/job alerts while the app is open. A saved alert is not proof it was seen.

**Background phone alerts:** connect web push through a supported service, register permitted devices and implement durable send/retry handling. Permission and browser support vary; some iPhones need Shona added to the Home Screen. Do not promise ringing or alerts on every closed browser. Do not rely on deferred email delivery as a fallback.

**Voice/video:** use a proven human-calling service with relay support, not Shona AI voice. Restrict calls to participants; include accept/decline, mute, camera toggle, end call, missed/unavailable/permission-denied states and cleanup. No recording by default. A video-chat prompt is not proof calling works.

Show actual calling-service charges and obtain separate owner approval before paid setup. Until configured and tested, report calls as blocked—not complete.

## Technical approach
- Reuse TanStack Start, Lovable Cloud and the existing authenticated customer layout. Add provider screens under authenticated routing, with server-enforced applicant/fundi/rider permissions; do not grant providers staff privileges.
- Reuse provider applications with additive account ownership and approval fields. Store roles separately, assigned only through authorized approval.
- Add participant-scoped conversations/messages, enquiry-to-order links, delivery tasks/offers, status audit records and durable notification events. Apply explicit grants and RLS to every new public table.
- Use authenticated server functions, transactional booking/offer acceptance and existing `unwrapClient` handling.
- Persist message IDs and deduplicate notifications/retries. Realtime subscriptions supplement durable reads and are cleaned up on unmount.
- Keep images private. Validate participant access before issuing short-lived photo links; add legitimate provider read paths without making the image bucket public.
- Dispatch expiry/retry needs an invoked durable scheduler, not browser timers or worker memory. Availability is distinct from having the app open.
- Restrict contact details, precise locations and verification evidence by relationship and purpose. Add conversation reporting and authorized support review with audit records.
- Keep customer names needed for enquiries in enquiry records; do not introduce a general customer-profile feature.

## Acceptance checks
Test real customer/fundi/rider sessions: approval, exact greetings, photo permissions, two-way chat/reload, alert deduplication, booking readback, nearest eligible rider, offer decline/expiry, competing accepts, pickup/return tasks, reassignment privacy and authorized tracking updates.

Test signed-out and cross-account denial, unapproved-provider denial and no customer communication fee. Verify push and real voice/video on supported devices after configuration; disclose unverified delivery.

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
- [Kenya Traffic Act — registration, licensing, insurance and motorcycle safety](https://new.kenyalaw.org/akn/ke/act/1953/39/eng@2024-04-26)
- [County business permissions](https://www.kenyatradeportal.go.ke/counties/licenses/p/field_county_value/All)
- [ODPC personal-data protection handbook](https://www.odpc.go.ke/wp-content/uploads/2024/02/PERSONAL-DATA-PROTECTION-HANDBOOK.pdf)