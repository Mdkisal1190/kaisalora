-- KAISALORA verified-payment foundation (no gateway is enabled by this migration).
-- Apply only when the payment backend is ready. Never mark an order paid from a browser redirect.
--
-- The server must first validate the transaction directly with the payment provider,
-- including provider transaction ID, amount, currency and successful status.
-- Only a trusted server using the Supabase service_role may call the RPC below.

create unique index if not exists orders_provider_reference_unique
  on public.orders (payment_provider, payment_reference)
  where payment_provider is not null
    and payment_reference is not null
    and payment_provider <> 'free';

create table if not exists public.payment_webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  provider_event_id text not null,
  order_id uuid references public.orders(id) on delete set null,
  processing_status text not null default 'received'
    check (processing_status in ('received', 'processed', 'ignored', 'failed')),
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  unique (provider, provider_event_id)
);

alter table public.payment_webhook_events enable row level security;
revoke all on public.payment_webhook_events from anon, authenticated;
grant all on public.payment_webhook_events to service_role;

create or replace function public.app_mark_order_paid_from_verified_gateway(
  p_order_id uuid,
  p_provider text,
  p_transaction_id text,
  p_amount numeric,
  p_currency text
)
returns boolean
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_order public.orders%rowtype;
begin
  -- This is deliberately unavailable to browsers and ordinary signed-in users.
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Trusted payment server required';
  end if;

  if p_order_id is null
     or nullif(trim(p_provider), '') is null
     or nullif(trim(p_transaction_id), '') is null
     or p_amount is null
     or p_amount < 0
     or nullif(trim(p_currency), '') is null then
    raise exception 'Invalid verified payment details';
  end if;

  select * into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'Order not found';
  end if;

  -- Idempotent retry: the same verified transaction is already recorded.
  if v_order.status = 'paid'
     and v_order.payment_provider = p_provider
     and v_order.payment_reference = p_transaction_id then
    return true;
  end if;

  if v_order.status <> 'pending' then
    return false;
  end if;

  -- Amount and currency must exactly match the server-created order.
  if v_order.total_amount <> p_amount
     or upper(coalesce(v_order.currency, '')) <> upper(trim(p_currency)) then
    raise exception 'Verified payment does not match order amount or currency';
  end if;

  update public.orders
  set status = 'paid',
      payment_provider = trim(p_provider),
      payment_reference = trim(p_transaction_id),
      paid_at = now(),
      updated_at = now()
  where id = p_order_id
    and status = 'pending';

  return found;
end;
$$;

revoke all on function public.app_mark_order_paid_from_verified_gateway(uuid, text, text, numeric, text)
  from public, anon, authenticated;
grant execute on function public.app_mark_order_paid_from_verified_gateway(uuid, text, text, numeric, text)
  to service_role;

notify pgrst, 'reload schema';
