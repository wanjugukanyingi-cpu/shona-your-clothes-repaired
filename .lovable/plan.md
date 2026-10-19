# Shona master refinement

## Preserve the experience
Keep the existing logo, colors, typography, spacing, garment batching, map, booking pages and tracking navigation. Make the requested changes within Shona, not a replacement app.

## What the inspection found
- Only the waitlist is saved in Lovable Cloud. Orders, photos and support requests currently live in browser storage.
- There is no customer sign-in or staff authorization. The internal dashboard is currently accessible without staff permissions.
- Listed tailors, verification badges and performance figures are sample data, not verified operational records.
- No sending domain is configured, so welcome, booking and support app emails are not operational.
- The existing three onboarding pages are the reasonable interpretation of “landing page page 3.” Their final page will offer Repair and Alteration.

## Implementation stages
1. **Customer accounts and access**
   Replace the landing CTA with Sign Up. Add email/password, Google and Lovable sign-in, confirmation and password recovery. Require sign-in for customer features. Do not create customer profiles. Keep the existing onboarding progression; carry Repair or Alteration into discovery and booking.
2. **Real bookings and private images**
   Keep browser storage only for an unfinished draft. Save submitted orders and garments to customer-owned Cloud records. Store images privately, show success only after saving, and prevent duplicate submissions. Preserve tracking stages. Treat selected times and prices as estimates until actually accepted.
3. **Capture and communication**
   Refine the existing upload with a garment guide, preview, replace/remove and plain-English prompts. Keep structured issue selection and optional notes. Do not claim AI diagnosis, moderation or reliable blur rejection without tested capabilities. Show tailor/delivery contact actions only when genuine contact details, assignment and permissions exist.
4. **Support and resolution**
   Reuse the guided support page. Require evidence for repair-quality concerns, but allow logistics concerns without after-repair images. Save stable order-linked requests before confirmation. Keep support status separate from delivery status. Add staff review, assigned reviewer, configurable response wording and audited redo/refund decisions. No automatic refunds or discounts; approval is not proof of payment processing.
5. **Internal operations and providers**
   Protect the existing internal dashboard with server-checked roles. Replace browser-derived analytics with actual records. Add searchable orders, support queue and separate tailor/delivery applications. Record checks, reviewer and approval reasons. Incomplete providers cannot be activated or assigned. Avoid fabricated neighborhood analytics and misleading small-sample rankings.
6. **Notifications and preferences**
   Connect individual welcome, booking, order and support events to a centralized idempotent notification log and retry process. Finish branded app email delivery after sender-domain setup. Store optional marketing consent and timestamps separately; do not send marketing through Lovable app emails.
7. **Acceptance and security**
   Test sign-up/sign-in, signed-out denial, customer isolation, admin denial, garment capture, full booking read-back, support evidence rules, resolution audit/duplicate prevention, provider activation gates and notification failure/idempotency. Report actual delivery as unverified until a provider-delivered email is tested.

## Technical approach
- Reuse TanStack Start, existing design components and the generated Cloud clients.
- Move private customer routes under the managed authenticated layout while preserving their URLs. Keep public landing, sign-in, recovery and service pages public.
- Add only missing tables: roles, orders/garments, private image references, support requests/history/resolutions, provider applications/assignments, preferences and notification event records. Apply explicit grants, owner/staff policies and narrow server-side validation.
- Keep privileged decisions in authenticated server functions, validate staff permissions before privileged writes and record architecture rules in AGENTS.md.
- Do not automatically migrate browser orders to real bookings or grant administrator access to the first registered customer.

## Setup and decisions still needed
- **Email:** configure a domain you own before app email delivery can be tested.
- **Email preference limitation:** built-in app email unsubscribe suppresses all app emails to that address, not marketing only. Account sign-in/recovery emails continue. Use a separate marketing service for promotional sending; do not promise independent necessary app emails after built-in unsubscribe.
- **Staff access:** identify the authorized founder/staff account after accounts exist; never infer admin privilege.
- **Providers:** real contacts, actual checks and applicable delivery documentation are required before activating providers. Keep unverified providers unavailable rather than inventing approvals.
- **Refund processing:** this brief adds audited approval records, not a payment system. Actual payouts require a configured payment/refund integration.

## Completion report
Provide changed and preserved functionality, data structures and pages, integration setup, passed checks and remaining blockers. Separate operational features from unverified or configuration-dependent work.