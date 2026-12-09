-- Synthetic fixture for the isolated Supabase CLI test stack.
-- No production data, keys, or user records are used.
create table public.profiles (id uuid primary key, role text not null default 'customer', updated_at timestamptz not null default now());
create table public.creators (id uuid primary key, application_status text not null default 'pending', updated_at timestamptz not null default now());
insert into public.profiles (id, role) values
('00000000-0000-0000-0000-000000000001','admin'),
('00000000-0000-0000-0000-000000000002','customer'),
('00000000-0000-0000-0000-000000000003','customer'),
('00000000-0000-0000-0000-000000000004','customer');
insert into public.creators (id, application_status) values ('00000000-0000-0000-0000-000000000003','pending');

create or replace function public.app_is_admin() returns boolean language sql stable security definer set search_path to '' as $$
 select exists(select 1 from public.profiles where id=auth.uid() and role='admin');
$$;
revoke all on function public.app_is_admin() from public, anon;
grant execute on function public.app_is_admin() to authenticated;

-- Baseline versions match the reviewed production bodies before NULL checks.
create or replace function public.app_admin_set_role(p_user uuid,p_role text) returns void language plpgsql security definer set search_path to '' as $$
begin
 if not public.app_is_admin() then raise exception 'Admins only'; end if;
 if p_role not in ('customer','creator','admin') then raise exception 'Invalid role'; end if;
 if p_user=auth.uid() and p_role<>'admin' then raise exception 'You cannot remove your own admin role'; end if;
 update public.profiles set role=p_role,updated_at=now() where id=p_user;
end $$;
create or replace function public.app_admin_review_creator(p_user uuid,p_status text) returns void language plpgsql security definer set search_path to '' as $$
begin
 if not public.app_is_admin() then raise exception 'Admins only'; end if;
 if p_status not in ('approved','rejected') then raise exception 'Invalid creator application decision'; end if;
 update public.creators set application_status=p_status,updated_at=now() where id=p_user;
 if not found then raise exception 'Creator application not found'; end if;
 if p_status='approved' then update public.profiles set role='creator',updated_at=now() where id=p_user; end if;
end $$;

-- Harmless placeholders validate the four ALTER FUNCTION signatures.
create or replace function public.app_admin_review_manual_bkash_payment(uuid,text,text) returns void language plpgsql security definer set search_path to 'public','auth' as $$ begin return; end $$;
create or replace function public.app_admin_review_manual_payment(uuid,text,text) returns void language plpgsql security definer set search_path to 'public','auth' as $$ begin return; end $$;
create or replace function public.app_submit_manual_bkash_payment(uuid,text) returns void language plpgsql security definer set search_path to 'public','auth' as $$ begin return; end $$;
create or replace function public.app_submit_manual_payment(uuid,text,text) returns void language plpgsql security definer set search_path to 'public','auth' as $$ begin return; end $$;

revoke all on function public.app_admin_set_role(uuid,text) from public,anon;
revoke all on function public.app_admin_review_creator(uuid,text) from public,anon;
revoke all on function public.app_admin_review_manual_bkash_payment(uuid,text,text) from public,anon;
revoke all on function public.app_admin_review_manual_payment(uuid,text,text) from public,anon;
revoke all on function public.app_submit_manual_bkash_payment(uuid,text) from public,anon;
revoke all on function public.app_submit_manual_payment(uuid,text,text) from public,anon;
grant execute on function public.app_admin_set_role(uuid,text) to authenticated;
grant execute on function public.app_admin_review_creator(uuid,text) to authenticated;
grant execute on function public.app_admin_review_manual_bkash_payment(uuid,text,text) to authenticated;
grant execute on function public.app_admin_review_manual_payment(uuid,text,text) to authenticated;
grant execute on function public.app_submit_manual_bkash_payment(uuid,text) to authenticated;
grant execute on function public.app_submit_manual_payment(uuid,text,text) to authenticated;
