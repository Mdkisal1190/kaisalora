-- Manual bKash payment submissions for KAISALORA.
-- This supports only a provider-authorized business/merchant collection number.
-- Never configure a personal P2P number for commercial collections.

create table if not exists public.manual_payment_submissions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  customer_id uuid not null references auth.users(id) on delete cascade,
  transaction_id text not null unique,
  amount numeric(12,2) not null check (amount > 0),
  currency text not null default 'BDT',
  status text not null default 'submitted'
    check (status in ('submitted','approved','rejected')),
  review_note text,
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists manual_payment_submissions_status_created_idx
  on public.manual_payment_submissions(status, created_at desc);
create index if not exists manual_payment_submissions_customer_idx
  on public.manual_payment_submissions(customer_id, created_at desc);

alter table public.manual_payment_submissions enable row level security;
revoke all on public.manual_payment_submissions from anon, authenticated;
grant select on public.manual_payment_submissions to authenticated;

drop policy if exists manual_payment_submissions_read_own_or_admin on public.manual_payment_submissions;
create policy manual_payment_submissions_read_own_or_admin
  on public.manual_payment_submissions
  for select to authenticated
  using (customer_id = auth.uid() or public.app_is_admin());

create or replace function public.app_submit_manual_bkash_payment(
  p_order_id uuid,
  p_transaction_id text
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
  v_txn text := upper(trim(coalesce(p_transaction_id, '')));
begin
  if v_user is null then raise exception 'Sign in required'; end if;
  if p_order_id is null or length(v_txn) < 6 or length(v_txn) > 80 then
    raise exception 'Enter a valid bKash transaction ID';
  end if;

  select * into v_order
  from public.orders
  where id = p_order_id and customer_id = v_user
  for update;

  if not found then raise exception 'Order not found'; end if;
  if v_order.status <> 'pending' then raise exception 'This order is no longer awaiting payment'; end if;
  if upper(coalesce(v_order.currency, '')) <> 'BDT' or v_order.total_amount <= 0 then
    raise exception 'Manual bKash payments are available only for paid BDT orders';
  end if;
  if v_order.payment_provider not in ('manual_bkash') and v_order.payment_provider is not null then
    raise exception 'A different payment method is already attached to this order';
  end if;

  if exists (
    select 1 from public.manual_payment_submissions
    where transaction_id = v_txn and order_id <> p_order_id
  ) then
    raise exception 'This transaction ID has already been submitted';
  end if;

  insert into public.manual_payment_submissions
    (order_id, customer_id, transaction_id, amount, currency, status, review_note, reviewed_by, reviewed_at)
  values
    (p_order_id, v_user, v_txn, v_order.total_amount, 'BDT', 'submitted', null, null, null)
  on conflict (order_id) do update
    set transaction_id = excluded.transaction_id,
        amount = excluded.amount,
        currency = excluded.currency,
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
  set payment_provider = 'manual_bkash',
      payment_reference = v_txn,
      updated_at = now()
  where id = p_order_id and status = 'pending';

  return v_submission_id;
end;
$$;

create or replace function public.app_admin_review_manual_bkash_payment(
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

  select * into v_submission
  from public.manual_payment_submissions
  where id = p_submission_id
  for update;

  if not found then raise exception 'Payment submission not found'; end if;
  if v_submission.status <> 'submitted' then
    raise exception 'This payment submission has already been reviewed';
  end if;

  select * into v_order from public.orders
  where id = v_submission.order_id for update;

  if not found or v_order.status <> 'pending'
     or v_order.customer_id <> v_submission.customer_id
     or v_order.total_amount <> v_submission.amount
     or upper(coalesce(v_order.currency, '')) <> upper(v_submission.currency)
     or v_order.payment_provider <> 'manual_bkash'
     or v_order.payment_reference <> v_submission.transaction_id then
    raise exception 'Order details do not match this payment submission';
  end if;

  if v_decision = 'approved' then
    update public.orders
    set status = 'paid', paid_at = now(), updated_at = now()
    where id = v_order.id and status = 'pending';
  else
    update public.orders
    set payment_provider = null, payment_reference = null, updated_at = now()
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

revoke all on function public.app_submit_manual_bkash_payment(uuid, text) from public, anon;
grant execute on function public.app_submit_manual_bkash_payment(uuid, text) to authenticated;
revoke all on function public.app_admin_review_manual_bkash_payment(uuid, text, text) from public, anon;
grant execute on function public.app_admin_review_manual_bkash_payment(uuid, text, text) to authenticated;

notify pgrst, 'reload schema';
