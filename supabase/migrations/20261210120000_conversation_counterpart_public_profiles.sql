-- Expose only the signed-in user's conversation counterpart's public identity fields.
-- SECURITY DEFINER is narrowly scoped and returns no email, bio, role, or other profile data.
create or replace function public.get_my_conversation_counterpart_profiles()
returns table (
  conversation_id uuid,
  counterpart_id uuid,
  display_name text,
  avatar_url text,
  counterpart_is_creator boolean
)
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select
    c.id as conversation_id,
    case when auth.uid() = c.customer_id then cr.id else p.id end as counterpart_id,
    case when auth.uid() = c.customer_id then cr.store_name else p.display_name end as display_name,
    case when auth.uid() = c.customer_id then cr.avatar_url else p.avatar_url end as avatar_url,
    (auth.uid() = c.customer_id) as counterpart_is_creator
  from public.conversations c
  left join public.creators cr on cr.id = c.creator_id
  left join public.profiles p on p.id = c.customer_id
  where auth.uid() is not null
    and auth.uid() in (c.customer_id, c.creator_id)
    and (
      auth.uid() = c.creator_id
      or cr.application_status = 'approved'
    );
$$;

revoke all on function public.get_my_conversation_counterpart_profiles() from public;
revoke all on function public.get_my_conversation_counterpart_profiles() from anon;
grant execute on function public.get_my_conversation_counterpart_profiles() to authenticated;

comment on function public.get_my_conversation_counterpart_profiles() is
  'Returns only the public display name and avatar of the signed-in user’s conversation counterpart, scoped to their own conversations.';
