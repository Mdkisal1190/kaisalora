-- KAISALORA MANUAL MIGRATION PART 6 OF 10.
-- Run parts in order, one at a time. Stop if any part reports an error.

$creator_stats$;

create or replace function public.app_admin_stats()
returns json language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.app_is_admin() then raise exception 'Admins only'; end if;
  return json_build_object(
    'users', (select count(*) from public.profiles),
    'creators', (select count(*) from public.profiles where role = 'creator'),
    'products', (select count(*) from public.products),
    'pending', (select count(*) from public.products where status = 'pending'),
    'published', (select count(*) from public.products where status = 'published'),
    'paid_orders', (select count(*) from public.orders where status = 'paid' and coalesce(payment_provider, '') <> 'free'),
    -- A global marketplace can have multiple currencies; never add them together.
    'revenue_by_currency', coalesce((
      select json_agg(json_build_object('currency', revenue_totals.currency, 'amount', revenue_totals.amount))
      from (
        select currency, sum(total_amount) as amount
        from public.orders
        where status = 'paid'
        group by currency
        order by currency
      ) as revenue_totals
    ), '[]'::json)
  );
end $$;

revoke all on function public.app_become_creator(text, text) from public, anon;
revoke all on function public.app_admin_set_role(uuid, text) from public, anon;
revoke all on function public.app_admin_review_creator(uuid, text) from public, anon;
revoke all on function public.app_claim_free_product(uuid) from public, anon;
revoke all on function public.app_can_manage_product_files(uuid) from public, anon;
revoke all on function public.app_creator_stats() from public, anon;
revoke all on function public.app_admin_stats() from public, anon;
grant execute on function public.app_become_creator(text, text) to authenticated;
grant execute on function public.app_admin_set_role(uuid, text) to authenticated;
grant execute on function public.app_admin_review_creator(uuid, text) to authenticated;
grant execute on function public.app_claim_free_product(uuid) to authenticated;
grant execute on function public.app_can_manage_product_files(uuid) to authenticated;
grant execute on function public.app_creator_stats() to authenticated;
grant execute on function public.app_admin_stats() to authenticated;
grant execute on function public.app_is_admin() to anon, authenticated;
grant execute on function public.app_is_creator() to anon, authenticated;
grant execute on function public.app_owns_product(uuid) to anon, authenticated;
grant execute on function public.app_has_purchased(uuid) to anon, authenticated;