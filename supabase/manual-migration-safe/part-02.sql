-- KAISALORA SAFE SQL PART 2 OF 14.
-- Run in order, one part at a time. Stop if any part reports an error.



alter table public.orders add column if not exists payment_provider text;
alter table public.orders add column if not exists payment_reference text;
alter table public.orders add column if not exists paid_at timestamptz;
alter table public.orders add column if not exists updated_at timestamptz not null default now();

alter table public.order_items add column if not exists created_at timestamptz not null default now();

alter table public.creators add column if not exists store_name text;
alter table public.creators add column if not exists bio text;
alter table public.creators add column if not exists website text;
alter table public.creators add column if not exists avatar_url text;
alter table public.creators add column if not exists is_verified boolean not null default false;
alter table public.creators add column if not exists updated_at timestamptz not null default now();

do $$ begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'products_price_nonnegative_kaisalora'
      and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint products_price_nonnegative_kaisalora
      check (price >= 0) not valid;
  end if;
end $$;

create index if not exists products_status_idx on public.products (status);
create index if not exists products_seller_idx on public.products (seller_id);
create index if not exists products_category_idx on public.products (category_id);
create index if not exists product_files_product_idx on public.product_files (product_id);
create index if not exists orders_customer_idx on public.orders (customer_id);
create index if not exists order_items_order_idx on public.order_items (order_id);
create index if not exists order_items_product_idx on public.order_items (product_id);

-- 2. Security-definer helpers used by RLS policies
create or replace function public.app_is_admin()
returns boolean language sql stable security definer set search_path = public, auth as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;