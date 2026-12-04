alter table public.site_settings
  add column if not exists site_name text not null default 'KAISALORA' check (char_length(site_name) between 1 and 60),
  add column if not exists logo_url text not null default '' check (char_length(logo_url) <= 500),
  add column if not exists primary_color text not null default '#111827' check (primary_color ~ '^#[0-9A-Fa-f]{6}$'),
  add column if not exists accent_color text not null default '#8B5CF6' check (accent_color ~ '^#[0-9A-Fa-f]{6}$'),
  add column if not exists default_currency text not null default 'USD' check (default_currency in ('USD','BDT')),
  add column if not exists bkash_number text not null default '' check (char_length(bkash_number) <= 30),
  add column if not exists nagad_number text not null default '' check (char_length(nagad_number) <= 30),
  add column if not exists payment_instructions text not null default '' check (char_length(payment_instructions) <= 500),
  add column if not exists ads_enabled boolean not null default false,
  add column if not exists ads_provider text not null default 'none' check (ads_provider in ('none','adsense')),
  add column if not exists ads_publisher_id text not null default '' check (char_length(ads_publisher_id) <= 80),
  add column if not exists ads_header_slot text not null default '' check (char_length(ads_header_slot) <= 40),
  add column if not exists ads_home_slot text not null default '' check (char_length(ads_home_slot) <= 40),
  add column if not exists ads_product_slot text not null default '' check (char_length(ads_product_slot) <= 40),
  add column if not exists footer_text text not null default '' check (char_length(footer_text) <= 300);

