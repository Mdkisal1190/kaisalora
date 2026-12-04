create table if not exists public.site_settings (
  id smallint primary key default 1 check (id = 1),
  announcement_text text not null default '' check (char_length(announcement_text) <= 240),
  hero_title text not null default 'Good ideas deserve to go further.' check (char_length(hero_title) between 1 and 100),
  hero_description text not null default 'Discover useful digital products and find tools for your next idea.' check (char_length(hero_description) <= 300),
  tagline text not null default 'Create. Discover. Sell.' check (char_length(tagline) <= 100),
  support_email text not null default '' check (char_length(support_email) <= 254),
  whatsapp_number text not null default '' check (char_length(whatsapp_number) <= 30),
  updated_at timestamptz not null default now()
);
insert into public.site_settings (id) values (1) on conflict (id) do nothing;
alter table public.site_settings enable row level security;
drop policy if exists kaisalora_site_settings_public_read on public.site_settings;
create policy kaisalora_site_settings_public_read on public.site_settings
  for select to anon, authenticated using (true);
drop policy if exists kaisalora_site_settings_admin_update on public.site_settings;
create policy kaisalora_site_settings_admin_update on public.site_settings
  for update to authenticated using ((select public.app_is_admin()))
  with check ((select public.app_is_admin()));
grant select on public.site_settings to anon, authenticated;
grant update on public.site_settings to authenticated;
