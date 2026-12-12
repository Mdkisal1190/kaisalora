# KAISALORA Messaging Readiness Audit — Updated

Date: 2026-12-10  
Scope: read-only inspection of hosted Supabase protections plus draft-branch app implementation. No production database or deployment changes made.

## Result

Messaging routes have been connected in draft PR #26, but messaging is **not launch-ready**. The latest CI run for commit `f363b9bfd98ba90334cdc128a1ef7f0b95a01cff` completed successfully: targeted messaging ESLint, Cloudflare Workers build, and production dependency audit all passed. No authenticated buyer/creator end-to-end test is claimed.

## Verified database protections

- `messages` and `conversations` have RLS enabled.
- Conversation SELECT is limited to customer and creator participants.
- Conversation INSERT is restricted to the authenticated customer, an approved creator, and no block relationship in either direction.
- Message SELECT and INSERT are participant-scoped. INSERT validates sender identity, starts `read_at` as NULL, validates attachment path/metadata and rejects blocked conversations.
- The recipient read policy restricts updates to incoming messages.
- Authenticated has column-level UPDATE on `messages.read_at`, but no table-level UPDATE on `messages`. Keep this narrow permission; do not grant broad table UPDATE.
- Authenticated has column-level UPDATE on `conversations.last_message_at`, but no table-level UPDATE on `conversations`.
- The AFTER INSERT trigger `messages_touch_conversation` updates `last_message_at`; the client does not need unrestricted conversation UPDATE.
- The `message-attachments` bucket is private, limited to 10 MB and JPEG/PNG/WEBP/PDF. Storage policies scope access to conversation participants and uploader folders.
- Message block and report tables have participant/admin-oriented RLS policies.

## Draft-branch app implementation

- `app/messages/page.js` now loads up to 100 participant-scoped conversations and renders last-message previews. It includes both buyer-side and creator-side threads.
- Creator-side rows intentionally show the other party as “Customer”; the current profiles SELECT policy does not permit exposing customer names to creators.
- `app/messages/[id]/page.js` now loads the conversation server-side through the public anon-key client, relies on RLS, checks participant identity and renders the existing Chat component.
- `app/messages/chat.js` now surfaces read-receipt update errors.
- `app/messages/start-conversation-button.js` can create/open a customer-to-creator conversation, but it does not yet attach product context.
- These changes are on draft PR #26 only. They have not been merged or deployed.
- Latest CI run #48481950007 passed all configured steps: dependency installation, targeted messaging ESLint, Cloudflare Workers build, and production dependency audit. Deployment job was skipped as expected for a pull-request event.
- No two-account live test has been run.

## Known product and launch blockers

1. `conversations` has no `product_id`. Product-linked conversations require a nullable FK, index and validation that the product belongs to the same creator and is eligible. Existing conversations must remain valid with NULL.
2. Migration history is materially out of sync: the latest read-only comparison found 29 applied hosted records and 16 tracked SQL migration files on main. Exact SQL sources for 16 hosted-only migration names remain unrecovered; timestamp differences also exist among shared names.
3. Do not author/apply production schema changes until the exact applied SQL is recovered and the migration history is reconciled.
4. Run two-account buyer/approved-creator tests, plus anon, pending creator and unrelated-user denial tests, including blocks, reports and attachments.
5. Confirm route behavior on mobile and verify private attachment access and signed URL expiry.

## Launch acceptance tests

- Anonymous users cannot list/read conversations or messages.
- Buyers see only their own conversations; creators see only conversations addressed to their creator profile.
- An unrelated authenticated user cannot read, send, update, block or fetch attachments for a conversation.
- Participants cannot change `customer_id`, `creator_id`, `sender_id`, `body` or `conversation_id` after creation.
- Recipient can mark only incoming messages as read; sender cannot mark their own messages as read.
- Read-receipt failures are visible.
- Message insert updates `last_message_at` through the trigger without broad UPDATE.
- Blocks prevent new messages and new conversation starts in both directions.
- Attachment objects remain private and signed URLs expire.
- Message reports are visible only to authorized moderators.
- Inbox and chat pass end-to-end tests on mobile and desktop.

This is an updated code/schema readiness audit, not a formal penetration test or proof that messaging is live. No production privileges, policies, triggers, data, checkout, payout or deployment settings were changed.


## Follow-up profile visibility work (draft only)

- Added a narrowly scoped SQL migration draft, `20261210120000_conversation_counterpart_public_profiles.sql`, defining `get_my_conversation_counterpart_profiles()`. It returns only conversation ID, counterpart ID, display name, avatar URL, and whether the counterpart is a creator; it requires an authenticated participant and does not return email, bio, or other profile fields.
- Inbox and conversation routes now call this RPC so a seller can see the buyer's display name/avatar and a buyer can see the seller's store name/avatar, without broadening direct SELECT access to `profiles`.
- The migration is **not applied**. Because the hosted migration ledger is materially out of sync and the exact SQL sources for 16 applied migrations remain unrecovered, it must not be deployed until the migration history is reconciled and this function is reviewed/tested on a disposable database.
- Buyer and seller profile-photo editors now disclose that the existing `product-media` bucket is public. Users should upload only photos they are comfortable sharing publicly. Buyer avatar URLs are not otherwise exposed through direct `profiles` table SELECT policies.
- Product-page inquiries now carry a verified product context in the first message body (title plus product URL) without changing the existing one-thread-per-buyer/seller schema. The conversation route rechecks that the product is still published and belongs to the conversation seller before rendering the context card. Product context is not a dedicated foreign-key field; that would require a separately reviewed schema migration.


### Counterpart RPC rollback-only validation

The draft function was syntax/behavior checked inside a single explicit transaction that was rolled back. A temporary conversation was created from an existing buyer profile and approved creator, then the function was evaluated under simulated buyer, seller, and unrelated-user JWT subjects. Results: buyer received exactly one seller counterpart row with seller identity; seller received exactly one buyer counterpart row with buyer identity; unrelated user received zero rows. The temporary conversation, function definition, grants, and temp objects were all rolled back. This is a database-level simulation, not a deployed migration or authenticated browser E2E test.


## 2026-12-12 follow-up — latest messaging code verification

- Current draft PR head: `d413acd85379bca194391c518d1e6b397b47246c`.
- GitHub Actions run **#414** for this exact head completed successfully. The build job passed dependency installation, currency unit tests, messaging route/component ESLint, currency ESLint, buyer/seller profile-editor ESLint, the Cloudflare Workers build, and the production dependency audit.
- The Cloudflare Worker deploy job was **skipped by the workflow condition** because this was a feature-branch push, not a push to `main`. This CI pass is not evidence that the feature is deployed to production.
- Added a small tested helper for recognizing incoming realtime message INSERT events; three focused Node tests pass (incoming other-user INSERT, own INSERT, and UPDATE/malformed events).
- Fixed the open-chat read-receipt path so incoming realtime INSERT events trigger the recipient read update.
- Added explicit block/unblock UI state and an unblock action. Its complete incoming-block visibility depends on the draft RLS policy described below.
- Added draft-only supporting indexes for message sender, block target, and reported message lookups.
- Added draft-only RLS policy allowing a conversation participant to see only block rows involving their own participant pair. This policy has **not** been applied to production.
- The counterpart-profile RPC, supporting indexes, and block-state policy remain draft SQL only. The hosted migration ledger still has 29 applied records versus 16 tracked SQL files on `main`; exact SQL source recovery for hosted-only migration records is still unresolved.
- PR #26 remains open, draft, and not mergeable against its current base. No rebase, force-push, merge, production SQL, or production deployment was performed.
- No authenticated two-account browser acceptance test has been performed. Therefore messaging remains **not launch-ready**; keep Buyer/Seller acceptance testing for after migration and deployment gates are cleared.
