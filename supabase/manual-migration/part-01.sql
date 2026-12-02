-- KAISALORA MANUAL MIGRATION PART 1 OF 10.
-- Run parts in order, one at a time. Stop if any part reports an error.

-- KAISALORA marketplace migration.
-- Reviewed against the existing Supabase schema and private bucket:
-- products use draft/pending/published/rejected;
-- orders use pending/paid/cancelled/refunded;
-- private downloads use the existing digital-products bucket.
-- This migration intentionally does not rewrite existing status constraints.

-- 1. Additive marketplace columns
alter table public.profiles add column if not exists role text not null default 'customer';
alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists bio text;
alter table public.profiles add column if not exists updated_at timestamptz not null default now();

do $$ begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_role_kaisalora_check'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_role_kaisalora_check
      check (role in ('customer', 'creator', 'admin')) not valid;
  end if;
end $$;

alter table public.categories add column if not exists description text;
alter table public.categories add column if not exists icon text;
alter table public.categories add column if not exists sort_order integer not null default 0;

alter table public.products add column if not exists short_description text;
alter table public.products add column if not exists thumbnail_url text;
alter table public.products add column if not exists is_featured boolean not null default false;
alter table public.products add column if not exists tags text[] not null default '{}';
alter table public.products add column if not exists rejection_reason text;
alter table public.products add column if not exists published_at timestamptz;
alter table public.products add column if not exists updated_at timestamptz not null default now();

alter table public.product_files add column if not exists file_name text;
alter table public.product_files add column if not exists file_size bigint;
alter table public.product_files add column if not exists mime_type text;

alter table public.orders add column if not exists payment_provider text;
alter table public.orders add column if not exists payment_reference text;
alter table public.orders add column if not exists paid_at timestamptz;
alter table public.orders add column if not exists updated_at timestamptz not null default now();

alter table public.order_items add column if not exists created_at timestamptz not null default now();

alter table public.creators add column if not exists store_name text;
alter table public.creators add column if not exists bio text;