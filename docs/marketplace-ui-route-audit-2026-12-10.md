# KAISALORA Public Creator Profile and Contact Entry Audit

Date: 2026-12-10  
Branch: `global-marketplace-foundation-plan`  
Scope: read-only inspection of the draft branch's Next.js route files. No app code or production settings changed during this audit.

## Findings

### 1. Public creator profile route is currently a placeholder

Initial inspection found that `app/creators/[id]/page.js` immediately redirected visitors to the homepage. The draft branch has since replaced that placeholder with a public approved-creator storefront query that selects only public profile fields and published products. The updated route has not yet passed current-head CI or live RLS tests.

**Impact:** the profile route is now implemented in draft code, but must not be described as live or launch-ready until CI and access-control tests pass.

### 2. Product page has no creator-contact entry point

Initial inspection found that the product detail page did not render creator contact. The draft branch now looks up the approved creator for the product seller and renders `StartConversationButton`. This creates or reuses a general creator conversation; it does not attach product context because the hosted `conversations` table has no `product_id`. Current-head CI and live RLS tests remain pending.

**Impact:** buyer-to-creator contact is now reachable from product details in draft code, but the conversation does not automatically identify the product that prompted it.

### 3. Start-conversation component exists but needs a reachable, reviewed route

`app/messages/start-conversation-button.js` can find or create a buyer-to-creator conversation and navigate to its chat. It checks sign-in and handles a duplicate-create race. However, the inspected public creator route redirects home, and the inspected product page does not render this component. The component is now mounted from both the public creator profile and product detail page in draft code. Verify both entry points with buyer, creator, pending-creator and signed-out test accounts.

## Safe implementation sequence

1. Recover and reconcile hosted migration SQL before any schema change.
2. Design a public creator-profile query that selects only intentionally public creator fields and published products. Never expose profile email, identity, payout, private moderation or account-security fields.
3. Replace the placeholder route only after confirming the public creator identity mapping and RLS policies. Do not use service-role queries to work around RLS.
4. Add a buyer contact action to the creator profile, restricted to approved creators and authenticated buyers as appropriate.
5. Add product-page contact only after a reviewed nullable `conversations.product_id` migration exists and validates that the product belongs to the same creator and is eligible for contact.
6. Test with a buyer account, an approved creator account, a pending creator, an unrelated user and a signed-out visitor.
7. Verify mobile layout and that hidden/unpublished creator products cannot leak through profile queries.

## Creator directory follow-up

The draft branch now also replaces the static `app/creators/page.js` page with a directory query limited to approved creators and selected public fields. Cards link to the public creator storefront. The directory is still subject to current-head CI and public-RLS testing; no creator registration has been opened.

## Status

- Approved creator directory: **implemented on draft branch; CI/RLS acceptance pending**.
- Public creator profile route: **implemented on draft branch; CI/RLS acceptance pending**.
- Product page creator/contact block: **implemented on draft branch; starts a general thread without product context**.
- Start-conversation component: **mounted on both inspected public entry points in draft code; live account tests pending**.
- Product-linked conversations: **blocked by schema gap and migration-history reconciliation**.
- No production database, checkout, payout, or deployment changes made.
