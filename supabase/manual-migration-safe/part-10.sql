-- KAISALORA SAFE SQL PART 10 OF 13.
-- Part 1 has already been applied. Run in order, one part at a time.
-- Stop if any part reports an error.



revoke all on public.order_items from anon, authenticated;
grant select on public.order_items to authenticated;

revoke all on public.creators from anon, authenticated;
grant select (id, created_at, store_name, bio, website, avatar_url, is_verified) on public.creators to anon, authenticated;
grant select (application_status) on public.creators to authenticated;
grant insert (id, store_name, bio, application_status) on public.creators to authenticated;
grant update (store_name, bio, website, avatar_url) on public.creators to authenticated;

-- 7. Replace policies on the seven marketplace tables so older permissive
-- policies cannot accidentally widen access (Postgres permissive policies OR).
do $$
declare r record;
begin
  for r in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in ('profiles','categories','products','product_files','orders','order_items','creators')
  loop
    execute format('drop policy %I on %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_files enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.creators enable row level security;

create policy kaisalora_profiles_select on public.profiles
  for select to authenticated using (id = auth.uid() or public.app_is_admin());
create policy kaisalora_profiles_insert on public.profiles
  for insert to authenticated with check (id = auth.uid());
create policy kaisalora_profiles_update on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy kaisalora_categories_select on public.categories
  for select to anon, authenticated using (true);