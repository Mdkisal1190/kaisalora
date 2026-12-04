-- Add provider-specific manual mobile-wallet submissions.
-- Only use approved bKash/Nagad business merchant accounts for commercial collection.
alter table public.manual_payment_submissions
  add column if not exists payment_method text not null default 'bkash'
  check (payment_method in ('bkash','nagad'));

create or replace function public.app_submit_manual_payment(
  p_order_id uuid,
  p_transaction_id text,
  p_payment_method text
)
returns uuid
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_user uuid := auth.uid();
  v_order public.orders%rowtype;
  v_submission_id uuid;
  v_method text := lower(trim(coalesce(p_payment_method, '')));
  v_txn text := upper(trim(coalesce(p_transaction_id, '')));
begin
  if v_user is null then raise exception 'Sign in required'; end if;
  if v_method not in ('bkash','nagad') then raise exception 'Choose a supported payment method'; end if;
  if p_order_id is null or length(v_txn) < 6 or length(v_txn) > 80 then
    raise exception 'Enter a valid transaction ID';
  end if;
  select * into v_order from public.orders
  where id = p_order_id and customer_id = v_user for update;
  if not found then raise exception 'Order not found'; end if;
  if v_order.status <> 'pending' then raise exception 'This order is no longer awaiting payment'; end if;
  if upper(coalesce(v_order.currency, '')) <> 'BDT' or v_order.total_amount <= 0 then
    raise exception 'Manual mobile-wallet payments are available only for paid BDT orders';
  end if;
  if v_order.payment_provider is not null
     and v_order.payment_provider not in ('manual_bkash','manual_nagad') then
    raise exception 'A different payment method is already attached to this order';
  end if;
  if exists (select 1 from public.manual_payment_submissions
             where transaction_id = v_txn and order_id <> p_order_id) then
    raise exception 'This transaction ID has already been submitted';
  end if;
  insert into public.manual_payment_submissions
    (order_id, customer_id, transaction_id, amount, currency, payment_method, status,
     review_note, reviewed_by, reviewed_at)
  values
    (p_order_id, v_user, v_txn, v_order.total_amount, 'BDT', v_method, 'submitted',
     null, null, null)
  on conflict (order_id) do update
    set transaction_id = excluded.transaction_id,
        amount = excluded.amount,
        currency = excluded.currency,
        payment_method = excluded.payment_method,
        status = 'submitted',
        review_note = null,
        reviewed_by = null,
        reviewed_at = null,
        updated_at = now()
    where public.manual_payment_submissions.status = 'rejected'
  returning id into v_submission_id;
  if v_submission_id is null then
    raise exception 'A payment submission is already awaiting review for this order';
  end if;
  update public.orders
  set payment_provider = 'manual_' || v_method,
      payment_reference = v_txn,
      updated_at = now()
  where id = p_order_id and status = 'pending';
  return v_submission_id;
end;
$$;

create or replace function public.app_admin_review_manual_payment(
  p_submission_id uuid,
  p_decision text,
  p_note text default null
)
returns boolean
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_submission public.manual_payment_submissions%rowtype;
  v_order public.orders%rowtype;
  v_decision text := lower(trim(coalesce(p_decision, '')));
begin
  if auth.uid() is null or not public.app_is_admin() then
    raise exception 'Administrator access required';
  end if;
  if p_submission_id is null or v_decision not in ('approved','rejected') then
    raise exception 'Invalid payment review request';
  end if;
  select * into v_submission from public.manual_payment_submissions
  where id = p_submission_id for update;
  if not found then raise exception 'Payment submission not found'; end if;
  if v_submission.status <> 'submitted' then raise exception 'This payment submission has already been reviewed'; end if;
  select * into v_order from public.orders where id = v_submission.order_id for update;
  if not found or v_order.status <> 'pending'
     or v_order.customer_id <> v_submission.customer_id
     or v_order.total_amount <> v_submission.amount
     or upper(coalesce(v_order.currency, '')) <> upper(v_submission.currency)
     or v_order.payment_provider <> ('manual_' || v_submission.payment_method)
     or v_order.payment_reference <> v_submission.transaction_id then
    raise exception 'Order details do not match this payment submission';
  end if;
  if v_decision = 'approved' then
    update public.orders set status = 'paid', paid_at = now(), updated_at = now()
    where id = v_order.id and status = 'pending';
  else
    update public.orders set payment_provider = null, payment_reference = null, updated_at = now()
    where id = v_order.id and status = 'pending';
  end if;
  update public.manual_payment_submissions
  set status = v_decision,
      review_note = nullif(trim(coalesce(p_note, '')), ''),
      reviewed_by = auth.uid(),
      reviewed_at = now(),
      updated_at = now()
  where id = p_submission_id;
  return true;
end;
$$;

revoke all on function public.app_submit_manual_payment(uuid,text,text) from public, anon;
grant execute on function public.app_submit_manual_payment(uuid,text,text) to authenticated;
revoke all on function public.app_admin_review_manual_payment(uuid,text,text) from public, anon;
grant execute on function public.app_admin_review_manual_payment(uuid,text,text) to authenticated;
notify pgrst, 'reload schema';
