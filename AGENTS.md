# Architecture rules
- Keep customer-only screens under the authenticated pathless layout so their existing URLs are preserved without server-side localStorage gates.
- Persist submitted orders and support through authenticated server functions and database transactions; browser storage contains only unfinished drafts.
- Store garment and support images in private owner-scoped storage; read them with expiring signed URLs.
- Verify operations permissions in every server handler and keep role assignment outside customer signup.
- Wrap every client call to a guarded server function with `unwrapClient` (src/lib/cloud.functions.ts): auth rejections arrive client-side as a raw Response, not a rejection, and would otherwise pass truthy checks.
- Route guards must throw `redirect()` outside try/catch (or use a one-line `.catch()` fallback), never rethrow it from a caught block.
- Garment photos must pass authenticated moderation and garment visibility checks before private upload; conversation photos are saved to the owner account before booking so chat can resume across devices.
- Keep one owner-scoped ongoing repair conversation with AI SDK UIMessage history and a structured current-garment brief; review hands off to the existing idempotent batch booking.
- Compose repair chat with installed AI Elements primitives and stream authenticated model calls through a server route; never send client-provided image URLs to the model without validating private owner paths.
