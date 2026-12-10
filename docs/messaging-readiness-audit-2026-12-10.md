# KAISALORA Messaging Readiness Audit — Reconciled

Date: 2026-12-10  
Scope: read-only inspection of the current `main` app code and hosted Supabase schema, table/column grants, RLS policies, trigger and storage configuration. No production changes made.

## Result

Messaging is **not launch-ready** because both user-facing routes remain placeholders. The hosted database does, however, already contain the narrow column-level permissions needed by the existing read-receipt update and the conversation-activity trigger. The earlier draft of this audit incorrectly treated missing table-level UPDATE grants as proof that these operations could not work; PostgreSQL column-level UPDATE grants are present and must be considered separately.

## Verified database protections

- `messages` and `conversations` have RLS enabled.
- Conversation SELECT is limited to the customer and creator participants.
- Conversation INSERT is restricted to the authenticated customer, an approved creator, and no block relationship in either direction.
- Message SELECT and INSERT are participant-scoped. INSERT validates sender identity, starts `read_at` as NULL, validates attachment path/metadata, and rejects blocked conversations.
- The `Recipients can mark messages as read` UPDATE policy restricts updates to incoming messages for conversation participants.
- Authenticated has **column-level UPDATE on `messages.read_at`**, but does not have table-level UPDATE on `messages`. The existing chat component updates only `read_at`, so this is the intended narrow permission shape; do not replace it with broad table UPDATE.
- Authenticated has **column-level UPDATE on `conversations.last_message_at`**, but does not have table-level UPDATE on `conversations`.
- An AFTER INSERT trigger, `messages_touch_conversation`, calls `touch_conversation_after_message()` to update `conversations.last_message_at`. The function uses an empty search_path and the narrow column permission is present. The client does not need unrestricted conversation UPDATE.
- The `message-attachments` bucket is private, limited to 10 MB and JPEG/PNG/WEBP/PDF. Storage policies scope upload/read/delete to conversation participants and uploader folders.
- Message block and report tables have participant/admin-oriented RLS policies.

## App-code blockers and fixes still needed

1. `app/messages/page.js` is an inbox placeholder; it does not query or render the user's conversations.
2. `app/messages/[id]/page.js` is a conversation placeholder; it does not load the conversation, validate participant access server-side, or render `Chat`.
3. `app/messages/chat.js` contains the chat UI and realtime refresh, but its initial read-receipt update ignores the returned error. Surface that error for testing and avoid silently implying that messages were marked as seen.
4. `conversations` has no `product_id`. Product-linked conversations require a nullable FK and index, plus server/database validation that the selected product belongs to the same creator and was eligible when the conversation began. Existing conversations must remain valid with NULL product_id.
5. Run end-to-end tests with separate buyer and creator accounts before enabling the feature. No such authenticated two-party live test is claimed by this audit.

## Migration-history reconciliation

A fresh read-only comparison on 2026-12-10 returned **29 applied migration records** from hosted Supabase and **16 tracked SQL migration files** in the repository's `main` branch. The earlier 27/15 counts in this audit were stale and are superseded by these latest counts. The version/name sets are not yet reconciled; matching names with different version timestamps and migrations present on only one side must be compared individually before drawing a complete missing-file list.

This is migration-source drift that must be reconciled before another database migration is authored or applied. Do not blindly replay migrations or edit production to make the histories appear aligned. First export/locate the exact applied SQL, compare schema/function/policy state, then commit the canonical migration files in order. The raw hosted history and repository directory listing were read only; no migration was applied.

## Launch acceptance tests

- Anonymous users cannot list or read conversations/messages.
- Buyers see only their own conversations; creators see only conversations addressed to their creator profile.
- An unrelated authenticated user cannot read, send, update, block, or fetch attachments for a conversation.
- Participants cannot change `customer_id`, `creator_id`, `sender_id`, `body`, or `conversation_id` after creation.
- Recipient can mark only incoming messages as read; sender cannot mark their own messages as read.
- The read-receipt update returns a visible error if it fails.
- Message insert updates `last_message_at` through the trigger without granting broad UPDATE.
- Blocks prevent new messages and new conversation starts in both directions.
- Attachment objects remain private and signed URLs expire.
- Message reports are visible to authorized moderators only.
- Inbox and chat pass end-to-end tests on mobile and desktop.

This is a reconciled read-only audit, not a production fix, formal penetration test, or proof of live messaging. No privileges, policies, triggers, app routes, payment settings, or production data were changed.
