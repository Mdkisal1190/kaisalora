# KAISALORA Marketplace Experience and Messaging Plan

Date: 2026-12-10  
Status: implementation in draft PR only; not merged or deployed.

## Product direction

KAISALORA is a worldwide digital-products multi-vendor marketplace with a Fiverr-inspired marketplace experience, not a Fiverr clone and not primarily a freelance-services marketplace.

- Buyers discover and buy downloadable digital products.
- KAISALORA-owned products and independent creators' products belong in one catalogue.
- Each creator can have a public store/profile and product portfolio.
- Buyers can contact creators for product questions and support.
- Buyers manage orders, downloads and conversations.
- Creators manage their profile, product submissions and customer conversations.
- Admins review creator applications, product submissions, reports, takedowns and support escalations.
- Payments, commissions, withdrawable earnings and payouts remain disabled until written provider approval and adult/legal eligibility are confirmed.

## Marketplace experience

1. Public creator stores: store name, avatar, bio, country display where safe, portfolio and published products. Profile-photo support must work for every account type (buyer and seller), regardless of gender: users may upload, preview, replace or remove their own photo; a neutral initials placeholder is used when no photo is set. Do not infer or require gender, and do not expose private account details. Validate image type/size, use private upload authorization and safe public image delivery.
2. Product-linked contact: buyer can message a creator from a product page with validated product context. Not implemented yet because conversations has no product_id.
3. Private inbox: participant-scoped conversation list, last-message preview and timestamps. Implemented on draft branch; unread count is still pending.
4. Conversation view: text messages, read state, realtime refresh and chronological history. Existing UI is now connected to a participant-checked route on the draft branch.
5. Safe attachments: allowlisted image/PDF files, 10 MB cap, private storage and short-lived signed URLs in existing chat component; requires two-account end-to-end verification.
6. Trust controls: block user, report message, admin review and escalation controls exist in the existing chat UI; end-to-end behavior still needs testing.
7. Creator workspace: profile editing, product submission/moderation state and message inbox.
8. Buyer workspace: orders, downloads and conversations.
9. Admin workspace: creator/product moderation queues and reported-content review.

## Current implementation status

- Hosted database has creators, conversations, messages, message_blocks and message_reports tables.
- Existing RLS limits conversation and message access to participants and includes block/report protections.
- The inbox route on branch `global-marketplace-foundation-plan` now queries conversations where the authenticated user is either customer or creator, then renders a private list with last-message previews.
- The conversation route now loads a conversation using the public anon-key server client, relies on RLS, confirms participant identity and renders the existing chat component.
- The creator-side inbox labels the other party as “Customer” because the current profile SELECT policy does not expose customer profile names to creators. Do not bypass that privacy boundary.
- Read-receipt update errors are surfaced in the chat UI instead of being silently ignored.
- Product context is not implemented: conversations currently has no product_id.
- The code is only in draft PR #26. It is not merged or deployed. CI run #48482810059 passed targeted messaging ESLint, Cloudflare Workers build, and production dependency audit on the then-current implementation/documentation head. A later launch-checklist documentation commit requires its own current-head CI confirmation.
- No authenticated two-account end-to-end test has been performed. Messaging must not be described as launch-ready.
- Public creator onboarding/selling remains gated.

## Safety and correctness checks still required

- Verify the attachment bucket remains private and object-level policies prevent cross-conversation access.
- Confirm conversation identity fields cannot be modified by participants.
- Verify message updates permit only recipient read-state changes, not sender/body/conversation rewrites.
- Test blocked users cannot send in existing conversations or create new ones, including race cases.
- Verify attachment path, MIME type and size metadata; test signed URL expiry.
- Add rate limits, spam/abuse throttles, retention and support escalation rules.
- Ensure admin access to private message content is limited to reported/escalated cases with an audit trail.
- Test realtime subscriptions and signed URLs on mobile networks and low-end Android devices.
- Do not expose private email, identity, payout or KYC details in public creator profiles.

## Product-context messaging design gate

Before adding product-linked conversations, prepare a review-only migration that:
- adds nullable `conversations.product_id` referencing the product table;
- preserves all existing conversations with NULL product_id;
- validates that the selected product belongs to the conversation's creator and is eligible for contact;
- adds a suitable index and tests RLS for buyer, creator, unrelated user and deleted/unpublished product cases.

Do not apply this migration until original hosted migration SQL has been recovered and the migration-history drift reconciled.

## Explicit scope boundaries

- Do not copy Fiverr branding, text, layout or proprietary assets. Use common marketplace patterns with KAISALORA's own design.
- No freelance gig bidding, service milestones or escrow are assumed.
- No payment collection, escrow, commission capture, creator balance withdrawal or payout is enabled.
