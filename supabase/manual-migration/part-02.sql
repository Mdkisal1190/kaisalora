-- KAISALORA MANUAL MIGRATION PART 2 OF 6.
-- Run parts in order, one at a time. Stop if any part reports an error.

-- 3. Create a profile for each new auth user without blocking signup.
create or replace function public.kaisalora_handle_new_user()
returns trigger language plpgsql security definer set search_path = public, auth as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'display_name', ''), split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
exception when others then
  -- Profile creation can be retried later; do not block authentication.
  return new;
end $$;

drop trigger if exists kaisalora_on_auth_user_created on auth.users;
create trigger kaisalora_on_auth_user_created
  after insert on auth.users
  for each row execute function public.kaisalora_handle_new_user();

insert into public.profiles (id, display_name)
select u.id, split_part(u.email, '@', 1)
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id)
on conflict (id) do nothing;

-- 4. Product guard: only admins can publish/reject/feature products.
create or replace function public.kaisalora_products_guard()
returns trigger language plpgsql security definer set search_path = public, auth as $$
begin
  new.updated_at := now();

  -- Only the trusted service role or a verified admin may bypass seller rules.
  -- A missing auth.uid() alone must never be treated as an admin session.
  if coalesce(auth.role(), '') = 'service_role' or public.app_is_admin() then
    if new.status = 'published' and (tg_op = 'INSERT' or old.status is distinct from 'published') then
      new.published_at := coalesce(new.published_at, now());
      new.rejection_reason := null;
    end if;
    return new;
  end if;

  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  if tg_op = 'INSERT' then
    new.seller_id := auth.uid();
    if coalesce(new.status, 'draft') not in ('draft', 'pending') then new.status := 'pending'; end if;
    new.is_featured := false;
    new.rejection_reason := null;
    new.published_at := null;
    return new;
  end if;

  new.seller_id := old.seller_id;
  new.is_featured := old.is_featured;
  new.published_at := old.published_at;

  if new.status is distinct from old.status
     and new.status not in ('draft', 'pending') then
    raise exception 'Only administrators can publish or reject products';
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
