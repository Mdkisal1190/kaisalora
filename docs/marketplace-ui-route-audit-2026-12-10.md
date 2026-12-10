# KAISALORA Public Creator Profile and Contact Entry Audit

Date: 2026-12-10  
Branch: `global-marketplace-foundation-plan`  
Scope: read-only inspection of the draft branch's Next.js route files. No app code or production settings changed during this audit.

## Findings

### 1. Public creator profile route is currently a placeholder

Inspected `app/creators/[id]/page.js`. It immediately redirects visitors to the homepage and does not load a creator profile.

**Impact:** the planned public creator store/profile experience is not implemented at this route. Do not describe public creator storefronts as available.

### 2. Product page has no creator-contact entry point

Inspected `app/product/[id]/page.js`. It loads published product fields including `seller_id`, but the rendered page does not show the creator identity or mount `StartConversationButton`.

**Impact:** buyers cannot start a conversation directly from the product detail page through the current implementation. Product-linked conversation context is also unavailable because the hosted `conversations` table has no `product_id`.

### 3. Start-conversation component exists but needs a reachable, reviewed route

`app/messages/start-conversation-button.js` can find or create a buyer-to-creator conversation and navigate to its chat. It checks sign-in and handles a duplicate-create race. However, the inspected public creator route redirects home, and the inspected product page does not render this component. The existence of the component alone does not make buyer contact discoverable.

## Safe implementation sequence

1. Recover and reconcile hosted migration SQL before any schema change.
2. Design a public creator-profile query that selects only intentionally public creator fields and published products. Never expose profile email, identity, payout, private moderation or account-security fields.
3. Replace the placeholder route only after confirming the public creator identity mapping and RLS policies. Do not use service-role queries to work around RLS.
4. Add a buyer contact action to the creator profile, restricted to approved creators and authenticated buyers as appropriate.
5. Add product-page contact only after a reviewed nullable `conversations.product_id` migration exists and validates that the product belongs to the same creator and is eligible for contact.
6. Test with a buyer account, an approved creator account, a pending creator, an unrelated user and a signed-out visitor.
7. Verify mobile layout and that hidden/unpublished creator products cannot leak through profile queries.

## Status

- Public creator profile route: **not implemented** (redirect placeholder).
- Product page creator/contact block: **not implemented**.
- Start-conversation component: **implemented on draft branch, but inspected public entry routes do not currently expose it**.
- Product-linked conversations: **blocked by schema gap and migration-history reconciliation**.
- No production database, checkout, payout, or deployment changes made.
