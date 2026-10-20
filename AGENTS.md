# Architecture rules
- Keep customer-only screens under the authenticated pathless layout so their existing URLs are preserved without server-side localStorage gates.
- Persist submitted orders and support through authenticated server functions and database transactions; browser storage contains only unfinished drafts.
- Store garment and support images in private owner-scoped storage; read them with expiring signed URLs.
- Verify operations permissions in every server handler and keep role assignment outside customer signup.