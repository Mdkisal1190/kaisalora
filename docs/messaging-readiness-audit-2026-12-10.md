# KAISALORA Messaging Readiness Audit

Date: 2026-12-10  
Scope: read-only inspection of messaging routes, component, hosted database grants, RLS and storage bucket policies. No production changes made.

## Result

Messaging foundations exist, but the feature is not launch-ready and the user-facing routes are deliberately placeholders.

## Verified strengths

- The message-attachments bucket exists and is private.
- Bucket limit is 10 MB and allowed MIME types are JPEG, PNG, WEBP and PDF.
- Storage policies restrict uploads to authenticated conversation participants, with the uploader's user ID in the second folder segment.
- Storage reads are restricted to authenticated conversation participants; delete is restricted to the sender's own folder.
- Conversation SELECT policy restricts reads to the two participants.
- Conversation INSERT policy allows a customer to start a conversation only with an approved creator, and checks block relationships.
- Message SELECT/INSERT policies restrict messages to conversation participants.
- Message INSERT checks sender identity, read_at is initially null, attachment metadata/path constraints and block relationships.
- Message block and report tables have participant/admin-oriented RLS policies.
- Existing chat component includes realtime subscription, message refresh, text and attachment composition, read receipts, block and report UI.

## Blocking issues discovered

1. Inbox route is a placeholder. It does not query or render the user's conversations.
2. Conversation route is a placeholder. It does not load the conversation, verify participant access and render the existing chat component.
3. Existing chat component is therefore not currently connected as a complete messaging route.
4. The chat component attempts to update messages.read_at, but the hosted database grants inspection found no UPDATE privilege for authenticated on public.messages. The current read-receipt update will fail at the SQL privilege layer even though an UPDATE RLS policy exists.
5. The conversations table has an UPDATE RLS policy, but the inspected authenticated table grants do not include UPDATE. Any client update of last_message_at would fail until a narrow and safe grant/RPC is designed.
6. The conversation schema has no product_id, so the UI cannot yet associate a buyer's question with a specific product.
7. The chat component's read-receipt call does not display the update error; this should be corrected so failures are visible during testing.
8. Conversation identity fields customer_id and creator_id must remain immutable to participants. Do not solve the missing UPDATE grant by granting broad unrestricted UPDATE on the table.

## Recommended safe fix design

- Keep customer_id and creator_id immutable after conversation creation.
- Prefer a narrowly scoped SECURITY DEFINER RPC or column-level UPDATE grant for recipient read_at only. Validate that the caller is the recipient and is a participant; do not permit sender/body/conversation_id rewrites.
- For conversation activity timestamps, use a trusted trigger on message insert or a narrowly scoped RPC. Do not give clients permission to alter participant IDs.
- If adding product context, add nullable product_id with FK to products and an index; validate that the product belongs to the same creator and was published when the conversation began. Existing conversations must remain valid with product_id NULL.
- Connect the inbox route to a participant-only conversation query with last-message preview and unread count.
- Connect the conversation route to server-side participant validation before rendering chat.
- Surface errors for message send, read receipt, attachment upload, block and report actions.
- Test blocked conversations, unrelated logged-in users, anonymous users, creator suspension, deleted/unpublished products and expired signed attachment URLs.

## Launch acceptance tests

- Anonymous user cannot list or read any conversation or message.
- Buyer sees only their own conversations and messages.
- Creator sees only conversations addressed to their creator profile.
- Unrelated authenticated user cannot read, send, update, block, or fetch attachments for a conversation.
- Participant cannot change customer_id, creator_id, sender_id, body, or conversation_id after creation.
- Recipient can mark only incoming messages as read.
- Sender cannot mark their own message as read.
- Block prevents new messages and new conversation starts in both directions.
- Attachment objects remain private and signed URLs expire.
- Message reports are visible to authorized moderators only, with review access audited.
- Inbox and chat pass end-to-end tests on mobile and desktop.

This is a read-only readiness report, not a production fix or proof of live messaging. No privileges or policies were changed.
