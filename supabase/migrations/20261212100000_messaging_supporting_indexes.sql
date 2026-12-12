-- Supporting indexes for message lookup and foreign-key maintenance.
-- These are additive and safe to apply after the repository migration ledger is reconciled.
create index if not exists messages_sender_id_idx
  on public.messages (sender_id);

create index if not exists message_blocks_blocked_id_idx
  on public.message_blocks (blocked_id);

create index if not exists message_reports_message_id_idx
  on public.message_reports (message_id);
