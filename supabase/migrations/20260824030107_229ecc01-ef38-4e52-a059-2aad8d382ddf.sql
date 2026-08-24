-- 1. Account status enum + profile columns
DO $$ BEGIN
  CREATE TYPE public.account_status AS ENUM ('en_attente', 'actif', 'suspendu');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS email TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS entity_type TEXT NOT NULL DEFAULT 'laboratoire',
  ADD COLUMN IF NOT EXISTS account_status public.account_status NOT NULL DEFAULT 'en_attente',
  ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS approved_by UUID;

-- Existing accounts keep working
UPDATE public.profiles p
SET account_status = 'actif',
    approved_at = COALESCE(p.approved_at, now()),
    email = COALESCE(NULLIF(p.email, ''), u.email)
FROM auth.users u
WHERE u.id = p.id;

-- 2. Signup trigger: no automatic attribution anymore
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_is_bootstrap_admin BOOLEAN := lower(COALESCE(NEW.email, '')) = 'omar.n.niane@gmail.com';
BEGIN
  INSERT INTO public.profiles (id, full_name, organization, job_title, phone, email, entity_type, account_status, approved_at)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'organization', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'job_title', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'phone', ''),
    COALESCE(NEW.email, ''),
    COALESCE(NULLIF(NEW.raw_user_meta_data ->> 'entity_type', ''), 'laboratoire'),
    CASE WHEN v_is_bootstrap_admin THEN 'actif'::public.account_status ELSE 'en_attente'::public.account_status END,
    CASE WHEN v_is_bootstrap_admin THEN now() ELSE NULL END
  )
  ON CONFLICT (id) DO NOTHING;

  IF v_is_bootstrap_admin THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'admin')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- Bootstrap admin if the account already exists
INSERT INTO public.user_roles (user_id, role)
SELECT u.id, 'admin'::public.app_role
FROM auth.users u
WHERE lower(u.email) = 'omar.n.niane@gmail.com'
ON CONFLICT (user_id, role) DO NOTHING;

-- 3. Attribution check helper
CREATE OR REPLACE FUNCTION public.can_manage_medicines(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = _user_id
      AND p.account_status = 'actif'
      AND (
        public.has_role(_user_id, 'admin')
        OR public.has_role(_user_id, 'laboratoire')
      )
  );
$$;
REVOKE ALL ON FUNCTION public.can_manage_medicines(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_manage_medicines(uuid) TO authenticated;

-- 4. Medicines: creation requires an approved attribution
DROP POLICY IF EXISTS medicines_owner_insert ON public.medicines;
CREATE POLICY medicines_owner_insert ON public.medicines
FOR INSERT TO authenticated
WITH CHECK (owner_id = auth.uid() AND public.can_manage_medicines(auth.uid()));

-- Notices: writing requires attribution too
DROP POLICY IF EXISTS notices_owner_write ON public.notices;
CREATE POLICY notices_owner_write ON public.notices
FOR INSERT TO authenticated
WITH CHECK (
  public.can_manage_medicines(auth.uid())
  AND EXISTS (
    SELECT 1 FROM public.medicines m
    WHERE m.id = notices.medicine_id
      AND (m.owner_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
  )
);

-- 5. Admin user management
CREATE POLICY profiles_admin_update ON public.profiles
FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY user_roles_admin_insert ON public.user_roles
FOR INSERT TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY user_roles_admin_delete ON public.user_roles
FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

GRANT INSERT, DELETE ON public.user_roles TO authenticated;
GRANT UPDATE ON public.profiles TO authenticated;
