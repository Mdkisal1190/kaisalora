# KAISALORA Marketplace Experience and Messaging Plan

Date: 2026-12-10  
Status: design/documentation only; no production changes.

## Product direction

KAISALORA is a digital-products multi-vendor marketplace with a Fiverr-inspired marketplace experience, not a Fiverr clone and not primarily a freelance-services marketplace.

- Buyers discover and buy downloadable digital products.
- KAISALORA-owned products and approved creators' products appear in the same catalogue.
- Each creator can have a public store/profile and a product portfolio.
- Buyers can contact creators for product questions and support.
- Buyers manage orders, downloads and support conversations.
- Creators manage their profile, product submissions and customer conversations.
- Admins review creator applications, product submissions, reports, takedowns and support escalations.
- Payments, commissions, earnings becoming withdrawable and payouts remain disabled until written provider approval and adult/legal eligibility are confirmed.

## Fiverr-inspired features to build

1. Public creator stores: store name, avatar, bio, country display where safe, portfolio and published products.
2. Product-linked contact: a buyer can message a creator from a product detail page, with the product context attached to the conversation.
3. Private inbox: conversation list, unread indicator, last-message preview and timestamps.
4. Conversation view: text messages, delivery/read state, realtime updates and chronological history.
5. Safe attachments: allowlisted image/PDF files, strict size limits, private storage and short-lived signed URLs.
6. Trust controls: block user, report message, report product, admin review and escalation.
7. Creator workspace: profile editing, product submission/moderation state and message inbox.
8. Buyer workspace: orders, downloads and conversations.
9. Admin workspace: creator/product moderation queues and reported content review.

## Current implementation verified from repository and hosted database

- Database tables exist for creators, conversations, messages, message_blocks and message_reports.
- RLS policies exist for conversation participants, approved-creator conversation starts, participant message reads/sends, read receipts, blocks and reports.
- Authenticated grants exist for intended conversation/message operations; anonymous users do not have message/conversation access.
- The existing messages/chat.js file contains a chat UI implementation with realtime message refresh, read receipts, text, JPG/PNG/WEBP/PDF attachments up to 10 MB, block and report controls.
- However, app/messages/page.js currently renders a “Messaging is coming later” placeholder.
- app/messages/[id]/page.js also renders a placeholder and does not load or render the existing chat component.
- Therefore, the actual inbox and conversation routes are NOT live as a complete user feature, despite the database and chat component foundations.
- The existing messages/start-conversation-button.js can create/open a customer-to-creator conversation, but the full end-to-end route still needs to be connected and tested.
- The existing conversation schema has no product_id context field. Product-specific pre-sale/support conversations need a safe design decision before migration.
- The creators page and creator workspace currently keep public creator onboarding/selling closed.

## Important safety and correctness checks before enabling messaging

- Confirm message-attachment bucket exists, is private, and has correct object-level RLS policies. Verify no public listing or public read.
- Review conversation UPDATE grants/policies so participants cannot change customer_id or creator_id, transfer a conversation, or modify protected fields.
- Use column-level grants or a trusted RPC for read receipt and last_message_at updates; don't allow arbitrary participant changes to conversation identity fields.
- Verify message update permissions permit only recipient read-state changes, not sender/body/conversation rewrites.
- Confirm blocked users cannot start new conversations or send messages in existing conversations, with race-safe server-side checks.
- Ensure attachment uploads are restricted to the participant's own conversation/user folder and that database metadata matches uploaded object path, type and size.
- Add rate limits, spam/abuse throttles, retention and support escalation rules.
- Ensure admin access to private message content is limited to reported/escalated cases with an audit trail.
- Test realtime subscriptions and signed URL expiry on mobile networks and low-end Android devices.
- Do not expose private email, identity, payout or KYC details in public creator profiles.

## Proposed safe implementation order

1. Verify bucket/object policies and exact column grants for conversation/message tables.
2. Prepare a review-only migration proposal to harden conversation updates, add any required message read-state constraints, and optionally add nullable product context to conversations with a safe FK/index.
3. Test migration on a disposable local database with existing conversations/messages and both blocked/unblocked participants.
4. Connect the inbox route to a participant-only inbox query and render the existing chat component from the conversation route after verifying participant access server-side.
5. Add a product-context message button to published creator products, with creator ID and product ID checked server-side.
6. Add unread counts and last-message previews using safe database-derived values.
7. Run end-to-end tests as anon, buyer, approved creator, pending creator, admin and unrelated authenticated user.
8. Keep public creator onboarding and any money-related features gated until legal/provider eligibility is settled.

## Explicit scope boundaries

- Do not copy Fiverr branding, text, layout or proprietary assets. Use common marketplace patterns with KAISALORA's own design.
- No freelance gig bidding, service milestones or escrow are assumed unless the owner explicitly changes the business model.
- No payment collection, escrow, commission capture, creator balance withdrawal or payout is enabled by this plan.
- This document is not evidence that messaging is live. It is an implementation plan based on a read-only repository/database snapshot.
