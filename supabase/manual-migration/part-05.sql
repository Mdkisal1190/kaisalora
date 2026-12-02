-- KAISALORA MANUAL MIGRATION PART 5 OF 10.
-- Run parts in order, one at a time. Stop if any part reports an error.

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

create or replace function public.app_claim_free_product(p_product uuid)
returns uuid language plpgsql security definer set search_path = public, auth as $$
declare
  uid uuid := auth.uid();
  v_price numeric;
  v_currency text;
  v_seller uuid;
  v_order uuid;
begin
  if uid is null then raise exception 'Not authenticated'; end if;

  -- Serialize claims for this user/product pair to prevent duplicate orders.
  perform pg_advisory_xact_lock(hashtextextended(uid::text || ':' || p_product::text, 0));

  select price, currency, seller_id
    into v_price, v_currency, v_seller
  from public.products
  where id = p_product and status = 'published'
  for share;

  if not found then raise exception 'Product not available'; end if;
  if v_seller = uid then raise exception 'You cannot claim your own product'; end if;
  if coalesce(v_price, 0) <> 0 then raise exception 'This product requires payment'; end if;
  if public.app_has_purchased(p_product) then return null; end if;

  insert into public.orders (customer_id, status, total_amount, currency, payment_provider, paid_at)
  values (uid, 'paid', 0, coalesce(v_currency, 'USD'), 'free', now())
  returning id into v_order;

  insert into public.order_items (order_id, product_id, price_at_purchase)
  values (v_order, p_product, 0);
  return v_order;
end $$;

-- Drop before changing the table-return signature to include currency.
drop function if exists public.app_creator_stats();

create function public.app_creator_stats()
returns table (product_id uuid, currency text, sales bigint, revenue numeric)
language sql stable security definer set search_path = public, auth as $creator_stats$
  select oi.product_id, o.currency, count(*)::bigint,
         coalesce(sum(oi.price_at_purchase), 0)
  from public.order_items oi
  join public.orders o on o.id = oi.order_id
  join public.products p on p.id = oi.product_id
  where p.seller_id = auth.uid() and o.status = 'paid'
  group by oi.product_id, o.currency;