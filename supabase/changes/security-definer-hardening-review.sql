-- KAISALORA SECURITY DEFINER hardening proposal
-- REVIEW ONLY — DO NOT RUN AGAINST PRODUCTION.
-- Apply only after a disposable/local Supabase environment exists and the
-- authenticated/anonymous/admin test matrix passes.
--
-- Scope:
--   1) Set an empty search_path on four manual-payment RPCs.
--   2) Add explicit NULL validation to two admin RPCs.
--
-- This file does not enable checkout, approve MoneyBag, create payouts, or
-- change any production data. The payment functions remain disabled at the
-- application/release level until legal/provider approval.

begin;

-- All referenced application objects are already schema-qualified in these
-- function bodies; built-in functions resolve from pg_catalog.
alter function public.app_admin_review_manual_bkash_payment(uuid, text, text)
  set search_path = '';
alter function public.app_admin_review_manual_payment(uuid, text, text)
  set search_path = '';
alter function public.app_submit_manual_bkash_payment(uuid, text)
  set search_path = '';
alter function public.app_submit_manual_payment(uuid, text, text)
  set search_path = '';

-- Explicitly reject NULL arguments instead of relying on SQL three-valued
-- logic or downstream NOT NULL constraints.
create or replace function public.app_admin_set_role(p_user uuid, p_role text)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
begin
  if not public.app_is_admin() then
    raise exception 'Admins only';
  end if;

  if p_user is null or p_role is null
     or p_role not in ('customer', 'creator', 'admin') then
    raise exception 'Invalid role request';
  end if;

  if p_user = auth.uid() and p_role <> 'admin' then
    raise exception 'You cannot remove your own admin role';
  end if;

  update public.profiles
  set role = p_role, updated_at = now()
  where id = p_user;

  if not found then
    raise exception 'Profile not found';
  end if;
end
$function$;

create or replace function public.app_admin_review_creator(p_user uuid, p_status text)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
begin
  if not public.app_is_admin() then
    raise exception 'Admins only';
  end if;

  if p_user is null or p_status is null
     or p_status not in ('approved', 'rejected') then
    raise exception 'Invalid creator application decision';
  end if;

  update public.creators
  set application_status = p_status, updated_at = now()
  where id = p_user;

  if not found then
    raise exception 'Creator application not found';
  end if;

  if p_status = 'approved' then
    update public.profiles
    set role = 'creator', updated_at = now()
    where id = p_user;
  end if;
end
$function$;

commit;

-- Mandatory post-application verification (LOCAL ONLY):
-- - Compare pg_get_functiondef() before/after.
-- - Verify proconfig/search_path is empty on all six changed functions.
-- - Verify EXECUTE ACLs are unchanged (no PUBLIC/anon grant).
-- - As anon, buyer, creator, non-admin, admin: confirm expected allow/deny.
-- - Confirm NULL p_user/p_role/p_status fail with the intended exception.
-- - Confirm admin can still review creator applications and set roles.
-- - Confirm all payment paths remain unavailable at the application layer.
-- - Run Supabase database advisors and the repository CI suite.
