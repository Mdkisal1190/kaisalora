-- KAISALORA MANUAL MIGRATION PART 4 OF 10.
-- Run parts in order, one at a time. Stop if any part reports an error.

  end if;

  if new.status is not distinct from old.status then
    new.rejection_reason := old.rejection_reason;
  end if;

  -- Any seller-editable content change to a live product sends it back
  -- to moderation, including metadata used by search and category pages.
  if old.status = 'published' and (
       new.title is distinct from old.title or
       new.description is distinct from old.description or
       new.short_description is distinct from old.short_description or
       new.slug is distinct from old.slug or
       new.category_id is distinct from old.category_id or
       new.thumbnail_url is distinct from old.thumbnail_url or
       new.tags is distinct from old.tags or
       new.price is distinct from old.price or
       new.currency is distinct from old.currency) then
    new.status := 'pending';
  end if;

  return new;
end $$;

drop trigger if exists kaisalora_products_guard on public.products;
create trigger kaisalora_products_guard
  before insert or update on public.products
  for each row execute function public.kaisalora_products_guard();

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