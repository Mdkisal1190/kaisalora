-- Allow the marketplace administrator to claim their own FREE product
-- for QA/download verification. Ordinary sellers still cannot self-claim.
create or replace function public.app_claim_free_product(p_product uuid)
returns uuid
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  uid uuid := auth.uid();
  v_price numeric;
  v_currency text;
  v_seller uuid;
  v_order uuid;
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;

  perform pg_advisory_xact_lock(
    hashtextextended(uid::text || ':' || p_product::text, 0)
  );

  select price, currency, seller_id
    into v_price, v_currency, v_seller
  from public.products
  where id = p_product and status = 'published'
  for share;

  if not found then
    raise exception 'Product not available';
  end if;

  if v_seller = uid and not public.app_is_admin() then
    raise exception 'You cannot claim your own product';
  end if;

  if coalesce(v_price, 0) <> 0 then
    raise exception 'This product requires payment';
  end if;

  if public.app_has_purchased(p_product) then
    return null;
  end if;

  insert into public.orders (
    customer_id, status, total_amount, currency, payment_provider, paid_at
  )
  values (
    uid, 'paid', 0, coalesce(v_currency, 'USD'), 'free', now()
  )
  returning id into v_order;

  insert into public.order_items (order_id, product_id, price_at_purchase)
  values (v_order, p_product, 0);

  return v_order;
end;
$$;

revoke all on function public.app_claim_free_product(uuid) from public, anon;
grant execute on function public.app_claim_free_product(uuid) to authenticated;

notify pgrst, 'reload schema';
