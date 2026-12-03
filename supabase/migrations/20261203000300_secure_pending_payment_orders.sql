-- Restrict paid-order creation to signed-in buyers and database-listed published prices.
create or replace function public.app_create_pending_paid_order(p_product_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_user_id uuid := auth.uid();
  v_product public.products%rowtype;
  v_order_id uuid;
begin
  if v_user_id is null then raise exception 'Sign in required'; end if;
  select * into v_product from public.products
  where id = p_product_id and status = 'published' for share;
  if not found then raise exception 'Published product not found'; end if;
  if v_product.price <= 0 then raise exception 'Free products must use the free claim flow'; end if;
  if v_product.seller_id = v_user_id then raise exception 'You cannot purchase your own product'; end if;
  insert into public.orders (customer_id,total_amount,currency,status)
  values (v_user_id,v_product.price,upper(coalesce(nullif(trim(v_product.currency),''),'BDT')),'pending')
  returning id into v_order_id;
  insert into public.order_items (order_id,product_id,price_at_purchase)
  values (v_order_id,v_product.id,v_product.price);
  return v_order_id;
end;
$$;
revoke all on function public.app_create_pending_paid_order(uuid) from public, anon;
grant execute on function public.app_create_pending_paid_order(uuid) to authenticated;

create or replace function public.app_set_pending_payment_reference(p_order_id uuid,p_provider text,p_transaction_id text)
returns boolean language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null or nullif(trim(p_provider),'') is null or nullif(trim(p_transaction_id),'') is null then
    raise exception 'Invalid payment reference request';
  end if;
  update public.orders set payment_provider=trim(p_provider),payment_reference=trim(p_transaction_id),updated_at=now()
  where id=p_order_id and customer_id=auth.uid() and status='pending'
    and payment_provider is null and payment_reference is null;
  return found;
end;
$$;
revoke all on function public.app_set_pending_payment_reference(uuid,text,text) from public, anon;
grant execute on function public.app_set_pending_payment_reference(uuid,text,text) to authenticated;

create or replace function public.app_cancel_own_pending_order(p_order_id uuid)
returns boolean language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  update public.orders set status='cancelled',updated_at=now()
  where id=p_order_id and customer_id=auth.uid() and status='pending';
  return found;
end;
$$;
revoke all on function public.app_cancel_own_pending_order(uuid) from public, anon;
grant execute on function public.app_cancel_own_pending_order(uuid) to authenticated;

notify pgrst, 'reload schema';