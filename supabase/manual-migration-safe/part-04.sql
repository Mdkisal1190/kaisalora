-- KAISALORA SAFE SQL PART 4 OF 13.
-- Part 1 has already been applied. Run in order, one part at a time.
-- Stop if any part reports an error.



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