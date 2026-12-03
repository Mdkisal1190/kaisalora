-- Keep public category reads while avoiding an overlapping admin ALL policy.
DROP POLICY IF EXISTS kaisalora_categories_admin ON public.categories;

CREATE POLICY kaisalora_categories_admin_insert ON public.categories
FOR INSERT TO authenticated
WITH CHECK ((SELECT public.app_is_admin()));

CREATE POLICY kaisalora_categories_admin_update ON public.categories
FOR UPDATE TO authenticated
USING ((SELECT public.app_is_admin()))
WITH CHECK ((SELECT public.app_is_admin()));

CREATE POLICY kaisalora_categories_admin_delete ON public.categories
FOR DELETE TO authenticated
USING ((SELECT public.app_is_admin()));
