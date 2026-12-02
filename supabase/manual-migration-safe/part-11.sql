-- KAISALORA SAFE SQL PART 11 OF 13.
-- Part 1 has already been applied. Run in order, one part at a time.
-- Stop if any part reports an error.


create policy kaisalora_categories_admin on public.categories
  for all to authenticated using (public.app_is_admin()) with check (public.app_is_admin());

create policy kaisalora_products_select on public.products
  for select to anon, authenticated
  using (status = 'published' or seller_id = auth.uid() or public.app_is_admin() or public.app_has_purchased(id));
create policy kaisalora_products_insert on public.products
  for insert to authenticated with check (seller_id = auth.uid() and public.app_is_creator());
create policy kaisalora_products_update on public.products
  for update to authenticated using (seller_id = auth.uid() or public.app_is_admin())
  with check (seller_id = auth.uid() or public.app_is_admin());
create policy kaisalora_products_delete on public.products
  for delete to authenticated
  using (public.app_is_admin() or (seller_id = auth.uid() and status in ('draft','pending','rejected')));

create policy kaisalora_product_files_select on public.product_files
  for select to authenticated
  using (public.app_is_admin() or public.app_owns_product(product_id) or public.app_has_purchased(product_id));
create policy kaisalora_product_files_insert on public.product_files
  for insert to authenticated
  with check (public.app_can_manage_product_files(product_id) and storage_path like (product_id::text || '/%'));
create policy kaisalora_product_files_delete on public.product_files
  for delete to authenticated
  using (public.app_can_manage_product_files(product_id));

create policy kaisalora_orders_select on public.orders
  for select to authenticated using (customer_id = auth.uid() or public.app_is_admin());
create policy kaisalora_order_items_select on public.order_items
  for select to authenticated
  using (public.app_is_admin() or exists (
    select 1 from public.orders o where o.id = order_id and o.customer_id = auth.uid()
  ));

create policy kaisalora_creators_select on public.creators
  for select to anon, authenticated
  using (application_status = 'approved' or id = auth.uid() or public.app_is_admin());