-- KAISALORA is owner-managed at launch. Public users must not apply for creator status.
REVOKE EXECUTE ON FUNCTION public.app_become_creator(text, text) FROM authenticated, PUBLIC;
