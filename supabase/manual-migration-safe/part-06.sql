-- KAISALORA SAFE SQL PART 6 OF 13.
-- Part 1 has already been applied. Run in order, one part at a time.
-- Stop if any part reports an error.



-- Admin-only creator application decision. Approval also grants creator role.
create or replace function public.app_admin_review_creator(p_user uuid, p_status text)
returns void language plpgsql security definer set search_path = public, auth as $creator_review$
begin
  if not public.app_is_admin() then raise exception 'Admins only'; end if;
  if p_status not in ('approved', 'rejected') then
    raise exception 'Invalid creator application decision';
  end if;

  update public.creators
  set application_status = p_status, updated_at = now()
  where id = p_user;

  if not found then raise exception 'Creator application not found'; end if;

  if p_status = 'approved' then
    update public.profiles
    set role = 'creator', updated_at = now()
    where id = p_user;
  end if;
end $creator_review$;