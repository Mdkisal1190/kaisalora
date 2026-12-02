-- KAISALORA MANUAL MIGRATION PART 4 OF 6.
-- Run parts in order, one at a time. Stop if any part reports an error.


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
$creator_stats$;

create or replace function public.app_admin_stats()
returns json language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.app_is_admin() then raise exception 'Admins only'; end if;
  return json_build_object(
    'users', (select count(*) from public.profiles),
    'creators', (select count(*) from public.profiles where role = 'creator'),
    'products', (select count(*) from public.products),
    'pending', (select count(*) from public.products where status = 'pending'),
    'published', (select count(*) from public.products where status = 'published'),
    'paid_orders', (select count(*) from public.orders where status = 'paid' and coalesce(payment_provider, '') <> 'free'),
    -- A global marketplace can have multiple currencies; never add them together.
    'revenue_by_currency', coalesce((
      select json_agg(json_build_object('currency', revenue_totals.currency, 'amount', revenue_totals.amount))
      from (
        select currency, sum(total_amount) as amount
        from public.orders
        where status = 'paid'
        group by currency
        order by currency
      ) as revenue_totals
    ), '[]'::json)
  );
end $$;

revoke all on function public.app_become_creator(text, text) from public, anon;
revoke all on function public.app_admin_set_role(uuid, text) from public, anon;
revoke all on function public.app_admin_review_creator(uuid, text) from public, anon;
revoke all on function public.app_claim_free_product(uuid) from public, anon;
revoke all on function public.app_can_manage_product_files(uuid) from public, anon;
revoke all on function public.app_creator_stats() from public, anon;
revoke all on function public.app_admin_stats() from public, anon;
grant execute on function public.app_become_creator(text, text) to authenticated;
grant execute on function public.app_admin_set_role(uuid, text) to authenticated;
grant execute on function public.app_admin_review_creator(uuid, text) to authenticated;
grant execute on function public.app_claim_free_product(uuid) to authenticated;
grant execute on function public.app_can_manage_product_files(uuid) to authenticated;
grant execute on function public.app_creator_stats() to authenticated;
grant execute on function public.app_admin_stats() to authenticated;
grant execute on function public.app_is_admin() to anon, authenticated;
grant execute on function public.app_is_creator() to anon, authenticated;
grant execute on function public.app_owns_product(uuid) to anon, authenticated;
grant execute on function public.app_has_purchased(uuid) to anon, authenticated;
