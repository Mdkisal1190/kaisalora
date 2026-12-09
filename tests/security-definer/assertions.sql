\set ON_ERROR_STOP on
do $$
declare fn regprocedure;
begin
 foreach fn in array array[
 'public.app_admin_set_role(uuid,text)'::regprocedure,
 'public.app_admin_review_creator(uuid,text)'::regprocedure,
 'public.app_admin_review_manual_bkash_payment(uuid,text,text)'::regprocedure,
 'public.app_admin_review_manual_payment(uuid,text,text)'::regprocedure,
 'public.app_submit_manual_bkash_payment(uuid,text)'::regprocedure,
 'public.app_submit_manual_payment(uuid,text,text)'::regprocedure
 ] loop
  if not exists(select 1 from pg_proc p where p.oid=fn and p.proconfig @> array['search_path=""']) then
   raise exception 'Unsafe or missing search_path on %',fn;
  end if;
  if has_function_privilege('anon',fn,'EXECUTE') then raise exception 'anon unexpectedly has EXECUTE on %',fn; end if;
  if not has_function_privilege('authenticated',fn,'EXECUTE') then raise exception 'authenticated lost EXECUTE on %',fn; end if;
 end loop;
end $$;

set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
do $$
begin
 begin
  perform public.app_admin_set_role('00000000-0000-0000-0000-000000000004','creator');
  raise exception 'Expected non-admin rejection';
 exception when others then if sqlerrm<>'Admins only' then raise; end if; end;
end $$;
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
do $$
begin
 begin
  perform public.app_admin_set_role(null,'creator');
  raise exception 'Expected NULL user rejection';
 exception when others then if sqlerrm<>'Invalid role request' then raise; end if; end;
 begin
  perform public.app_admin_set_role('00000000-0000-0000-0000-000000000004',null);
  raise exception 'Expected NULL role rejection';
 exception when others then if sqlerrm<>'Invalid role request' then raise; end if; end;
 begin
  perform public.app_admin_set_role('00000000-0000-0000-0000-000000000001','customer');
  raise exception 'Expected self-demotion rejection';
 exception when others then if sqlerrm<>'You cannot remove your own admin role' then raise; end if; end;
 begin
  perform public.app_admin_review_creator(null,'approved');
  raise exception 'Expected NULL creator rejection';
 exception when others then if sqlerrm<>'Invalid creator application decision' then raise; end if; end;
 begin
  perform public.app_admin_review_creator('00000000-0000-0000-0000-000000000003',null);
  raise exception 'Expected NULL status rejection';
 exception when others then if sqlerrm<>'Invalid creator application decision' then raise; end if; end;
 perform public.app_admin_set_role('00000000-0000-0000-0000-000000000004','creator');
 perform public.app_admin_review_creator('00000000-0000-0000-0000-000000000003','approved');
end $$;
reset role;

do $$
begin
 if (select role from public.profiles where id='00000000-0000-0000-0000-000000000004')<>'creator' then raise exception 'Role assignment did not persist'; end if;
 if (select application_status from public.creators where id='00000000-0000-0000-0000-000000000003')<>'approved' then raise exception 'Creator approval did not persist'; end if;
 if (select role from public.profiles where id='00000000-0000-0000-0000-000000000003')<>'creator' then raise exception 'Creator approval did not assign creator role'; end if;
end $$;
select 'PASS: isolated SQL contract checks completed' as result;
