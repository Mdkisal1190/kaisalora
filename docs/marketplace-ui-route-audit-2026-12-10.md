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

## Remaining acceptance sequence

1. Keep the current creator directory, public storefront and general creator-contact code in draft PR #26 until current-head CI and live access-control tests pass.
2. Test public directory/storefront visibility with approved, pending and unrelated creator records. Confirm only intentionally public profile fields and published products are returned; never expose email, identity, payout, private moderation or account-security fields.
3. Test the general creator-contact action from both the storefront and product detail page with signed-out, buyer, approved-creator, pending-creator and unrelated accounts. Confirm the UI does not claim the product is attached to the conversation.
4. Run the two-account buyer/approved-creator messaging matrix, including participant-only reads, sends, read receipts, block/report behavior, private attachments and signed URL expiry.
5. Recover and reconcile hosted migration SQL before any schema change. Do not use service-role queries to work around RLS.
6. Only after migration recovery, design a nullable `conversations.product_id` migration with a constraint that the product belongs to the same creator and is eligible for contact; test on a disposable database before considering production.
7. Verify mobile layout and that hidden/unpublished creator products cannot leak through directory, profile or product queries.

## Creator directory follow-up

The draft branch now also replaces the static `app/creators/page.js` page with a directory query limited to approved creators and selected public fields. Cards link to the public creator storefront. The directory is still subject to current-head CI and public-RLS testing; no creator registration has been opened.

## Status

- Approved creator directory: **implemented on draft branch; CI/RLS acceptance pending**.
- Public creator profile route: **implemented on draft branch; CI/RLS acceptance pending**.
- Product page creator/contact block: **implemented on draft branch; starts a general thread without product context**.
- Start-conversation component: **mounted on both inspected public entry points in draft code; live account tests pending**.
- Product-linked conversations: **blocked by schema gap and migration-history reconciliation**.
- No production database, checkout, payout, or deployment changes made.
