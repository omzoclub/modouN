-- ENUMS
CREATE TYPE public.app_role AS ENUM ('admin', 'laboratoire');
CREATE TYPE public.medicine_status AS ENUM ('brouillon', 'soumis', 'publie');
CREATE TYPE public.lang_code AS ENUM ('fr', 'wo', 'en');

-- UPDATED_AT HELPER
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- PROFILES
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  organization TEXT NOT NULL DEFAULT '',
  job_title TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- USER ROLES
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role
  );
$$;

CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
FOR SELECT TO authenticated
USING (id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "profiles_insert_own" ON public.profiles
FOR INSERT TO authenticated WITH CHECK (id = auth.uid());
CREATE POLICY "profiles_update_own" ON public.profiles
FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

CREATE POLICY "user_roles_select_own_or_admin" ON public.user_roles
FOR SELECT TO authenticated
USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

-- SIGNUP TRIGGER
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, organization, job_title, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'organization', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'job_title', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'phone', '')
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'laboratoire')
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- MEDICINES
CREATE TABLE public.medicines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  generic_name TEXT NOT NULL DEFAULT '',
  dosage TEXT NOT NULL DEFAULT '',
  form TEXT NOT NULL DEFAULT '',
  presentation TEXT NOT NULL DEFAULT '',
  manufacturer TEXT NOT NULL DEFAULT '',
  distributor TEXT NOT NULL DEFAULT '',
  reference TEXT NOT NULL DEFAULT '',
  status public.medicine_status NOT NULL DEFAULT 'brouillon',
  version TEXT NOT NULL DEFAULT '1.0',
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX medicines_owner_idx ON public.medicines(owner_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.medicines TO authenticated;
GRANT SELECT ON public.medicines TO anon;
GRANT ALL ON public.medicines TO service_role;
ALTER TABLE public.medicines ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER medicines_updated_at BEFORE UPDATE ON public.medicines
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE POLICY "medicines_public_read_published" ON public.medicines
FOR SELECT TO anon, authenticated
USING (status = 'publie');
CREATE POLICY "medicines_owner_read" ON public.medicines
FOR SELECT TO authenticated
USING (owner_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "medicines_owner_insert" ON public.medicines
FOR INSERT TO authenticated WITH CHECK (owner_id = auth.uid());
CREATE POLICY "medicines_owner_update" ON public.medicines
FOR UPDATE TO authenticated
USING (owner_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
WITH CHECK (owner_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "medicines_owner_delete" ON public.medicines
FOR DELETE TO authenticated
USING (owner_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

-- NOTICES
CREATE TABLE public.notices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  medicine_id UUID NOT NULL REFERENCES public.medicines(id) ON DELETE CASCADE,
  language public.lang_code NOT NULL,
  video_url TEXT,
  description TEXT NOT NULL DEFAULT '',
  indications TEXT NOT NULL DEFAULT '',
  usage TEXT NOT NULL DEFAULT '',
  posology TEXT NOT NULL DEFAULT '',
  contraindications TEXT NOT NULL DEFAULT '',
  precautions TEXT NOT NULL DEFAULT '',
  side_effects TEXT NOT NULL DEFAULT '',
  storage TEXT NOT NULL DEFAULT '',
  is_published BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (medicine_id, language)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notices TO authenticated;
GRANT SELECT ON public.notices TO anon;
GRANT ALL ON public.notices TO service_role;
ALTER TABLE public.notices ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER notices_updated_at BEFORE UPDATE ON public.notices
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE POLICY "notices_public_read_published" ON public.notices
FOR SELECT TO anon, authenticated
USING (
  is_published AND EXISTS (
    SELECT 1 FROM public.medicines m
    WHERE m.id = notices.medicine_id AND m.status = 'publie'
  )
);
CREATE POLICY "notices_owner_read" ON public.notices
FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.medicines m
    WHERE m.id = notices.medicine_id
      AND (m.owner_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
  )
);
CREATE POLICY "notices_owner_write" ON public.notices
FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.medicines m
    WHERE m.id = notices.medicine_id
      AND (m.owner_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
  )
);
CREATE POLICY "notices_owner_update" ON public.notices
FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.medicines m
    WHERE m.id = notices.medicine_id
      AND (m.owner_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.medicines m
    WHERE m.id = notices.medicine_id
      AND (m.owner_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
  )
);
CREATE POLICY "notices_owner_delete" ON public.notices
FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.medicines m
    WHERE m.id = notices.medicine_id
      AND (m.owner_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
  )
);

-- NOTICE VERSIONS
CREATE TABLE public.notice_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  medicine_id UUID NOT NULL REFERENCES public.medicines(id) ON DELETE CASCADE,
  version TEXT NOT NULL,
  snapshot JSONB NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX notice_versions_medicine_idx ON public.notice_versions(medicine_id);
GRANT SELECT, INSERT ON public.notice_versions TO authenticated;
GRANT ALL ON public.notice_versions TO service_role;
ALTER TABLE public.notice_versions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "notice_versions_owner_read" ON public.notice_versions
FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.medicines m
    WHERE m.id = notice_versions.medicine_id
      AND (m.owner_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
  )
);
CREATE POLICY "notice_versions_owner_insert" ON public.notice_versions
FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.medicines m
    WHERE m.id = notice_versions.medicine_id
      AND (m.owner_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
  )
);

-- SCANS
CREATE TABLE public.scans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  medicine_id UUID NOT NULL REFERENCES public.medicines(id) ON DELETE CASCADE,
  language public.lang_code,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX scans_medicine_idx ON public.scans(medicine_id, created_at DESC);
GRANT INSERT ON public.scans TO anon, authenticated;
GRANT SELECT ON public.scans TO authenticated;
GRANT ALL ON public.scans TO service_role;
ALTER TABLE public.scans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "scans_public_insert" ON public.scans
FOR INSERT TO anon, authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.medicines m
    WHERE m.id = scans.medicine_id AND m.status = 'publie'
  )
);
CREATE POLICY "scans_owner_read" ON public.scans
FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.medicines m
    WHERE m.id = scans.medicine_id
      AND (m.owner_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
  )
);