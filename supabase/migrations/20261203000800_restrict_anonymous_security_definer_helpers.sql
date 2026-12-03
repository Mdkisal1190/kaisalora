-- Anonymous visitors only need public catalog rows; helper functions remain
-- available to signed-in RLS policies, not to the anon or PUBLIC roles.
DROP POLICY IF EXISTS kaisalora_products_select ON public.products;
CREATE POLICY kaisalora_products_select_anon ON public.products
FOR SELECT TO anon USING (status = 'published');
CREATE POLICY kaisalora_products_select_authenticated ON public.products
FOR SELECT TO authenticated
USING (
  status = 'published'
  OR seller_id = (SELECT auth.uid())
  OR (SELECT public.app_is_admin())
  OR (SELECT public.app_has_purchased(id))
);

DROP POLICY IF EXISTS kaisalora_creators_select ON public.creators;
CREATE POLICY kaisalora_creators_select_anon ON public.creators
FOR SELECT TO anon USING (application_status = 'approved');
CREATE POLICY kaisalora_creators_select_authenticated ON public.creators
FOR SELECT TO authenticated
USING (
  application_status = 'approved'
  OR id = (SELECT auth.uid())
  OR (SELECT public.app_is_admin())
);

REVOKE ALL ON FUNCTION public.app_has_purchased(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.app_is_admin() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.app_is_creator() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.app_owns_product(uuid) FROM PUBLIC, anon;
