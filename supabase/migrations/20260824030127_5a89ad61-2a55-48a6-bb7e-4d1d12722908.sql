REVOKE ALL ON FUNCTION public.can_manage_medicines(uuid) FROM anon;
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM anon;
