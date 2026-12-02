-- KAISALORA MANUAL MIGRATION PART 3 OF 6.
-- Run parts in order, one at a time. Stop if any part reports an error.

-- 5. RPCs
-- Creator signup submits an application; it never grants creator privileges.
create or replace function public.app_become_creator(p_store_name text, p_bio text default null)
returns void language plpgsql security definer set search_path = public, auth as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Not authenticated'; end if;
  if coalesce(length(trim(p_store_name)), 0) < 2 then raise exception 'Store name is too short'; end if;

  insert into public.profiles (id, display_name)
  select u.id, split_part(u.email, '@', 1)
  from auth.users u where u.id = uid
  on conflict (id) do nothing;

  insert into public.creators as current_creator (id, store_name, bio, application_status)
  values (uid, left(trim(p_store_name), 80), left(coalesce(p_bio, ''), 1000), 'pending')
  on conflict (id) do update
    set store_name = excluded.store_name,
        bio = excluded.bio,
        application_status = case
          when current_creator.application_status = 'approved' then 'approved'
          else 'pending'
        end,
        updated_at = now();
end $$;

create or replace function public.app_admin_set_role(p_user uuid, p_role text)
returns void language plpgsql security definer set search_path = public, auth as $$
begin
  if not public.app_is_admin() then raise exception 'Admins only'; end if;
  if p_role not in ('customer', 'creator', 'admin') then raise exception 'Invalid role'; end if;
  if p_user = auth.uid() and p_role <> 'admin' then raise exception 'You cannot remove your own admin role'; end if;
  update public.profiles set role = p_role, updated_at = now() where id = p_user;
end $$;

-- Admin-only creator application decision. Approval also grants creator role.
create or replace function public.app_admin_review_creator(p_user uuid, p_status text)
returns void language plpgsql security definer set search_path = public, auth as $creator_review$
begin
  if not public.app_is_admin() then raise exception 'Admins only'; end if;
  if p_status not in ('approved', 'rejected') then
    raise exception 'Invalid creator application decision';
  end if;

  update public.creators
  set application_status = p_status, updated_at = now()
  where id = p_user;

  if not found then raise exception 'Creator application not found'; end if;

  if p_status = 'approved' then
    update public.profiles
    set role = 'creator', updated_at = now()
    where id = p_user;
  end if;
end $creator_review$;