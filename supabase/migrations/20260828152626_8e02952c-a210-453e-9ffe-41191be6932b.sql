CREATE OR REPLACE FUNCTION public.can_manage_accounts(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = _user_id
      AND p.account_status = 'actif'
      AND (public.has_role(_user_id, 'admin') OR public.has_role(_user_id, 'editeur'))
  );
$$;

REVOKE ALL ON FUNCTION public.can_manage_accounts(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_manage_accounts(uuid) TO authenticated, service_role;

DROP POLICY IF EXISTS profiles_admin_update ON public.profiles;
CREATE POLICY profiles_admin_update ON public.profiles
FOR UPDATE TO authenticated
USING (public.can_manage_accounts(auth.uid()))
WITH CHECK (public.can_manage_accounts(auth.uid()));

DROP POLICY IF EXISTS profiles_select_own_or_admin ON public.profiles;
CREATE POLICY profiles_select_own_or_admin ON public.profiles
FOR SELECT TO authenticated
USING (id = auth.uid() OR public.can_manage_accounts(auth.uid()));

DROP POLICY IF EXISTS user_roles_admin_insert ON public.user_roles;
CREATE POLICY user_roles_admin_insert ON public.user_roles
FOR INSERT TO authenticated
WITH CHECK (
  public.has_role(auth.uid(), 'admin')
  OR (public.can_manage_accounts(auth.uid()) AND role = 'laboratoire')
);

DROP POLICY IF EXISTS user_roles_admin_delete ON public.user_roles;
CREATE POLICY user_roles_admin_delete ON public.user_roles
FOR DELETE TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  OR (public.can_manage_accounts(auth.uid()) AND role = 'laboratoire')
);

DROP POLICY IF EXISTS user_roles_select_own_or_admin ON public.user_roles;
CREATE POLICY user_roles_select_own_or_admin ON public.user_roles
FOR SELECT TO authenticated
USING (user_id = auth.uid() OR public.can_manage_accounts(auth.uid()));
