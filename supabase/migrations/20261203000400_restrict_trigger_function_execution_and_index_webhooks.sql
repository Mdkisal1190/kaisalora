-- Keep trigger/event-trigger implementation functions out of the public RPC surface.
REVOKE ALL ON FUNCTION public.kaisalora_handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.kaisalora_products_guard() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;

-- Cover the webhook event foreign key for efficient order-based lookups.
CREATE INDEX IF NOT EXISTS payment_webhook_events_order_id_idx
  ON public.payment_webhook_events(order_id);
