-- Preserve existing RLS access rules while avoiding per-row auth function evaluation.
-- Supabase recommends wrapping auth.uid()/helper calls in SELECT for initplan caching.

DROP POLICY IF EXISTS kaisalora_creators_select ON public.creators;
CREATE POLICY kaisalora_creators_select ON public.creators FOR SELECT TO anon, authenticated
USING (application_status = 'approved' OR id = (SELECT auth.uid()) OR (SELECT public.app_is_admin()));

DROP POLICY IF EXISTS kaisalora_creators_update ON public.creators;
CREATE POLICY kaisalora_creators_update ON public.creators FOR UPDATE TO authenticated
USING (id = (SELECT auth.uid()))
WITH CHECK (id = (SELECT auth.uid()));

DROP POLICY IF EXISTS kaisalora_order_items_select ON public.order_items;
CREATE POLICY kaisalora_order_items_select ON public.order_items FOR SELECT TO authenticated
USING (
  (SELECT public.app_is_admin())
  OR EXISTS (
    SELECT 1 FROM public.orders o
    WHERE o.id = order_items.order_id
      AND o.customer_id = (SELECT auth.uid())
  )
);

DROP POLICY IF EXISTS kaisalora_orders_select ON public.orders;
CREATE POLICY kaisalora_orders_select ON public.orders FOR SELECT TO authenticated
USING (customer_id = (SELECT auth.uid()) OR (SELECT public.app_is_admin()));

DROP POLICY IF EXISTS kaisalora_products_delete ON public.products;
CREATE POLICY kaisalora_products_delete ON public.products FOR DELETE TO authenticated
USING ((SELECT public.app_is_admin()) OR (seller_id = (SELECT auth.uid()) AND status IN ('draft', 'pending', 'rejected')));

DROP POLICY IF EXISTS kaisalora_products_insert ON public.products;
CREATE POLICY kaisalora_products_insert ON public.products FOR INSERT TO authenticated
WITH CHECK (seller_id = (SELECT auth.uid()) AND (SELECT public.app_is_creator()));

DROP POLICY IF EXISTS kaisalora_products_select ON public.products;
CREATE POLICY kaisalora_products_select ON public.products FOR SELECT TO anon, authenticated
USING (
  status = 'published'
  OR seller_id = (SELECT auth.uid())
  OR (SELECT public.app_is_admin())
  OR (SELECT public.app_has_purchased(id))
);

DROP POLICY IF EXISTS kaisalora_products_update ON public.products;
CREATE POLICY kaisalora_products_update ON public.products FOR UPDATE TO authenticated
USING (seller_id = (SELECT auth.uid()) OR (SELECT public.app_is_admin()))
WITH CHECK (seller_id = (SELECT auth.uid()) OR (SELECT public.app_is_admin()));

DROP POLICY IF EXISTS kaisalora_profiles_insert ON public.profiles;
CREATE POLICY kaisalora_profiles_insert ON public.profiles FOR INSERT TO authenticated
WITH CHECK (id = (SELECT auth.uid()));

DROP POLICY IF EXISTS kaisalora_profiles_select ON public.profiles;
CREATE POLICY kaisalora_profiles_select ON public.profiles FOR SELECT TO authenticated
USING (id = (SELECT auth.uid()) OR (SELECT public.app_is_admin()));

DROP POLICY IF EXISTS kaisalora_profiles_update ON public.profiles;
CREATE POLICY kaisalora_profiles_update ON public.profiles FOR UPDATE TO authenticated
USING (id = (SELECT auth.uid()))
WITH CHECK (id = (SELECT auth.uid()));
