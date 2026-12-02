-- KAISALORA SAFE SQL PART 3 OF 14.
-- Run in order, one part at a time. Stop if any part reports an error.



create or replace function public.app_is_creator()
returns boolean language sql stable security definer set search_path = public, auth as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('creator', 'admin'));
$$;

create or replace function public.app_owns_product(p_product uuid)
returns boolean language sql stable security definer set search_path = public, auth as $owns_product$
  select exists (select 1 from public.products where id = p_product and seller_id = auth.uid());
$owns_product$;

-- Sellers may manage deliverable files only while a product is not published.
-- To change files on a live product, first send the product back through moderation.
create or replace function public.app_can_manage_product_files(p_product uuid)
returns boolean language sql stable security definer set search_path = public, auth as $manage_product_files$
  select exists (
    select 1 from public.products p
    where p.id = p_product
      and (public.app_is_admin()
        or (p.seller_id = auth.uid() and p.status in ('draft','pending','rejected')))
  );
$manage_product_files$;

create or replace function public.app_has_purchased(p_product uuid)
returns boolean language sql stable security definer set search_path = public, auth as $$
  select exists (
    select 1
    from public.order_items oi
    join public.orders o on o.id = oi.order_id
    where oi.product_id = p_product
      and o.customer_id = auth.uid()
      and o.status = 'paid'
  );
$$;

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