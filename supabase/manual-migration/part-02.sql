-- KAISALORA MANUAL MIGRATION PART 2 OF 10.
-- Run parts in order, one at a time. Stop if any part reports an error.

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