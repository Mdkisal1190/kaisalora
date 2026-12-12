-- Let each participant see only the block state for their own shared conversation.
-- This allows the chat UI to distinguish "I blocked them" from "they blocked me".
create policy "Conversation participants can view block state"
on public.message_blocks
for select
to authenticated
using (
  exists (
    select 1
    from public.conversations c
    where (
      (c.customer_id = (select auth.uid()) and c.creator_id = message_blocks.blocked_id and message_blocks.blocker_id = c.customer_id)
      or
      (c.creator_id = (select auth.uid()) and c.customer_id = message_blocks.blocked_id and message_blocks.blocker_id = c.creator_id)
      or
      (c.customer_id = (select auth.uid()) and c.creator_id = message_blocks.blocker_id and message_blocks.blocked_id = c.customer_id)
      or
      (c.creator_id = (select auth.uid()) and c.customer_id = message_blocks.blocker_id and message_blocks.blocked_id = c.creator_id)
    )
  )
);
