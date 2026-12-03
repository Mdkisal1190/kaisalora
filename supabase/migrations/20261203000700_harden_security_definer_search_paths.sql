-- Remove writable schemas from SECURITY DEFINER function resolution.
-- All application tables and auth helpers in these functions are schema-qualified.
ALTER FUNCTION public.app_admin_review_creator(uuid, text) SET search_path = '';
ALTER FUNCTION public.app_admin_set_role(uuid, text) SET search_path = '';
ALTER FUNCTION public.app_admin_stats() SET search_path = '';
ALTER FUNCTION public.app_become_creator(text, text) SET search_path = '';
ALTER FUNCTION public.app_can_manage_product_files(uuid) SET search_path = '';
ALTER FUNCTION public.app_cancel_own_pending_order(uuid) SET search_path = '';
ALTER FUNCTION public.app_claim_free_product(uuid) SET search_path = '';
ALTER FUNCTION public.app_create_pending_paid_order(uuid) SET search_path = '';
ALTER FUNCTION public.app_creator_stats() SET search_path = '';
ALTER FUNCTION public.app_has_purchased(uuid) SET search_path = '';
ALTER FUNCTION public.app_is_admin() SET search_path = '';
ALTER FUNCTION public.app_is_creator() SET search_path = '';
ALTER FUNCTION public.app_mark_order_paid_from_verified_gateway(uuid, text, text, numeric, text) SET search_path = '';
ALTER FUNCTION public.app_owns_product(uuid) SET search_path = '';
ALTER FUNCTION public.app_set_pending_payment_reference(uuid, text, text) SET search_path = '';
ALTER FUNCTION public.kaisalora_handle_new_user() SET search_path = '';
ALTER FUNCTION public.kaisalora_products_guard() SET search_path = '';
