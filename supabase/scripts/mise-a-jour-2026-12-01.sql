-- =============================================================================
-- SPIS — mise à jour du 01/12/2026, à coller dans Supabase › SQL Editor
-- Contient : sécurité (comptes, rôles, validation) + posologie et audio.
-- Tout s'applique en une transaction : en cas d'erreur, rien n'est modifié.
-- Peut être rejoué sans risque.
-- AVANT : faire une sauvegarde (Database › Backups).
-- =============================================================================
BEGIN;

-- =============================================================================
-- Security hardening — accounts, roles, admin actions and publication workflow
-- Audit 2026-12-01 findings: C1, C3, E1, E2, E3, E4, F2, F5
-- Tests: supabase/tests/10_security.test.sql (scripts/test-rls.sh)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 0. Trusted context = no end-user JWT at all: service_role key, SQL editor,
--    migrations. An anonymous API request is NOT trusted (role 'anon').
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_trusted_context()
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT auth.uid() IS NULL
     AND coalesce(nullif(auth.role(), ''), 'none') NOT IN ('anon', 'authenticated');
$$;

-- -----------------------------------------------------------------------------
-- 1. Role helpers: a role only counts for an ACTIVE account, and a user can
--    only ask about themselves (no probing other people's roles). (F2)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles r
    JOIN public.profiles p ON p.id = r.user_id
    WHERE r.user_id = _user_id
      AND r.role = _role
      AND p.account_status = 'actif'
  )
  AND (
    public.is_trusted_context()
    OR _user_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.user_roles r2
      JOIN public.profiles p2 ON p2.id = r2.user_id
      WHERE r2.user_id = auth.uid() AND r2.role = 'admin' AND p2.account_status = 'actif'
    )
  );
$$;

CREATE OR REPLACE FUNCTION public.can_manage_medicines(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT (public.is_trusted_context() OR _user_id = auth.uid())
    AND (public.has_role(_user_id, 'admin') OR public.has_role(_user_id, 'laboratoire'));
$$;

CREATE OR REPLACE FUNCTION public.can_manage_accounts(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT (public.is_trusted_context() OR _user_id = auth.uid())
    AND (public.has_role(_user_id, 'admin') OR public.has_role(_user_id, 'editeur'));
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL AND public.has_role(auth.uid(), 'admin');
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_trusted_context() TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 2. Admin audit log (F5). Written only by the SECURITY DEFINER functions below.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_audit_log (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action text NOT NULL,
  target_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  target_medicine_id uuid REFERENCES public.medicines(id) ON DELETE SET NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS admin_audit_log_created_idx ON public.admin_audit_log (created_at DESC);
ALTER TABLE public.admin_audit_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_audit_log FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.admin_audit_log TO authenticated;
GRANT ALL ON public.admin_audit_log TO service_role;
DROP POLICY IF EXISTS admin_audit_log_admin_read ON public.admin_audit_log;
CREATE POLICY admin_audit_log_admin_read ON public.admin_audit_log
FOR SELECT TO authenticated
USING (public.is_admin());

CREATE OR REPLACE FUNCTION public.write_audit(
  _action text, _target_user uuid, _target_medicine uuid, _details jsonb
) RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  INSERT INTO public.admin_audit_log (actor_id, action, target_user_id, target_medicine_id, details)
  VALUES (auth.uid(), _action, _target_user, _target_medicine, coalesce(_details, '{}'::jsonb));
$$;
REVOKE ALL ON FUNCTION public.write_audit(text, uuid, uuid, jsonb) FROM PUBLIC, anon, authenticated;

-- -----------------------------------------------------------------------------
-- 3. Profiles: users edit only their own contact fields. Status, approval and
--    entity type change only through admin_set_account_status(). (C1, E2)
-- -----------------------------------------------------------------------------
REVOKE INSERT, UPDATE, DELETE ON public.profiles FROM authenticated, anon;
GRANT UPDATE (full_name, organization, job_title, phone) ON public.profiles TO authenticated;
DROP POLICY IF EXISTS profiles_insert_own ON public.profiles;
DROP POLICY IF EXISTS profiles_admin_update ON public.profiles;
-- profiles_update_own (id = auth.uid()) stays, now limited to the columns above.

-- -----------------------------------------------------------------------------
-- 4. Roles: no direct writes from the API; admin_set_role() only. (E2)
-- -----------------------------------------------------------------------------
REVOKE INSERT, UPDATE, DELETE ON public.user_roles FROM authenticated, anon;
DROP POLICY IF EXISTS user_roles_admin_insert ON public.user_roles;
DROP POLICY IF EXISTS user_roles_admin_delete ON public.user_roles;

-- -----------------------------------------------------------------------------
-- 5. Admin RPCs
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_set_account_status(
  _target uuid, _status public.account_status
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor uuid := auth.uid();
  v_old public.account_status;
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;
  IF NOT public.can_manage_accounts(v_actor) THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
  IF _target = v_actor THEN
    RAISE EXCEPTION 'cannot_modify_self' USING ERRCODE = '42501';
  END IF;
  IF NOT public.has_role(v_actor, 'admin') AND EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = _target AND role IN ('admin', 'editeur')
  ) THEN
    RAISE EXCEPTION 'forbidden_target' USING ERRCODE = '42501';
  END IF;

  SELECT account_status INTO v_old FROM public.profiles WHERE id = _target FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'not_found' USING ERRCODE = 'P0002';
  END IF;

  UPDATE public.profiles
  SET account_status = _status,
      approved_at = CASE WHEN _status = 'actif' THEN now() ELSE approved_at END,
      approved_by = CASE WHEN _status = 'actif' THEN v_actor ELSE approved_by END
  WHERE id = _target;

  PERFORM public.write_audit('account_status', _target, NULL,
    jsonb_build_object('from', v_old, 'to', _status));
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_set_role(
  _target uuid, _role public.app_role, _granted boolean
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor uuid := auth.uid();
  v_is_admin boolean;
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;
  IF NOT public.can_manage_accounts(v_actor) THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
  IF _target = v_actor THEN
    RAISE EXCEPTION 'cannot_modify_self' USING ERRCODE = '42501';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = _target) THEN
    RAISE EXCEPTION 'not_found' USING ERRCODE = 'P0002';
  END IF;

  v_is_admin := public.has_role(v_actor, 'admin');
  IF NOT v_is_admin THEN
    IF _role <> 'laboratoire' THEN
      RAISE EXCEPTION 'forbidden_role' USING ERRCODE = '42501';
    END IF;
    IF EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _target AND role IN ('admin', 'editeur')) THEN
      RAISE EXCEPTION 'forbidden_target' USING ERRCODE = '42501';
    END IF;
  END IF;

  IF _granted THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (_target, _role)
    ON CONFLICT (user_id, role) DO NOTHING;
  ELSE
    IF _role = 'admin' AND (
      SELECT count(*) FROM public.user_roles r JOIN public.profiles p ON p.id = r.user_id
      WHERE r.role = 'admin' AND p.account_status = 'actif' AND r.user_id <> _target
    ) = 0 THEN
      RAISE EXCEPTION 'last_admin' USING ERRCODE = '42501';
    END IF;
    DELETE FROM public.user_roles WHERE user_id = _target AND role = _role;
  END IF;

  PERFORM public.write_audit(CASE WHEN _granted THEN 'role_granted' ELSE 'role_revoked' END,
    _target, NULL, jsonb_build_object('role', _role));
END;
$$;

REVOKE ALL ON FUNCTION public.admin_set_account_status(uuid, public.account_status) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_set_role(uuid, public.app_role, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_account_status(uuid, public.account_status) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_role(uuid, public.app_role, boolean) TO authenticated;

-- -----------------------------------------------------------------------------
-- 6. Signup trigger: no hard-coded admin any more. (E3)
--    Grant the first admin once, by hand, from the SQL editor (see
--    docs/SECURITE.md). Existing admins keep their role.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_entity text := lower(coalesce(NEW.raw_user_meta_data ->> 'entity_type', ''));
BEGIN
  IF v_entity NOT IN ('laboratoire', 'fabricant', 'distributeur') THEN
    v_entity := 'laboratoire';
  END IF;

  INSERT INTO public.profiles (id, full_name, organization, job_title, phone, email, entity_type, account_status)
  VALUES (
    NEW.id,
    left(coalesce(NEW.raw_user_meta_data ->> 'full_name', ''), 160),
    left(coalesce(NEW.raw_user_meta_data ->> 'organization', ''), 160),
    left(coalesce(NEW.raw_user_meta_data ->> 'job_title', ''), 160),
    left(coalesce(NEW.raw_user_meta_data ->> 'phone', ''), 40),
    coalesce(NEW.email, ''),
    v_entity,
    'en_attente'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- -----------------------------------------------------------------------------
-- 7. Medicines: review columns, server-generated QR token, image path check.
-- -----------------------------------------------------------------------------
ALTER TABLE public.medicines
  ADD COLUMN IF NOT EXISTS review_note text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS reviewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS submitted_at timestamptz;

CREATE OR REPLACE FUNCTION public.generate_medicine_token()
RETURNS text
LANGUAGE plpgsql
VOLATILE
SET search_path = public
AS $$
DECLARE
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  raw bytea;
  out text;
  i int;
BEGIN
  LOOP
    raw := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
    out := '';
    FOR i IN 0..7 LOOP
      out := out || substr(alphabet, (get_byte(raw, i) % 32) + 1, 1);
    END LOOP;
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.medicines WHERE token = out);
  END LOOP;
  RETURN out;
END;
$$;
REVOKE ALL ON FUNCTION public.generate_medicine_token() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.generate_medicine_token() TO authenticated, service_role;
ALTER TABLE public.medicines ALTER COLUMN token SET DEFAULT public.generate_medicine_token();

-- Images must sit in the owner's own folder: <owner_id>/<uuid>.<ext>  (E4)
ALTER TABLE public.medicines DROP CONSTRAINT IF EXISTS medicines_image_path_owner;
ALTER TABLE public.medicines ADD CONSTRAINT medicines_image_path_owner CHECK (
  image_url IS NULL
  OR image_url ~ ('^' || owner_id::text || '/[0-9a-f-]{36}\.(jpg|jpeg|png|webp)$')
) NOT VALID;

-- -----------------------------------------------------------------------------
-- 8. Publication workflow (C3). Owners: brouillon <-> soumis, publie -> brouillon.
--    Only an admin publishes, through admin_review_medicine().
--    A medicine under review or published is frozen for its owner.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.medicines_guard()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF public.is_trusted_context() OR public.is_admin() THEN
    RETURN NEW;
  END IF;
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'brouillon' THEN
      RAISE EXCEPTION 'Un nouveau médicament est toujours créé en brouillon' USING ERRCODE = '42501';
    END IF;
    NEW.token := public.generate_medicine_token();
    NEW.published_at := NULL;
    NEW.submitted_at := NULL;
    NEW.review_note := '';
    NEW.reviewed_at := NULL;
    NEW.reviewed_by := NULL;
    RETURN NEW;
  END IF;

  IF NEW.owner_id IS DISTINCT FROM OLD.owner_id
     OR NEW.token IS DISTINCT FROM OLD.token
     OR NEW.published_at IS DISTINCT FROM OLD.published_at
     OR NEW.submitted_at IS DISTINCT FROM OLD.submitted_at
     OR NEW.review_note IS DISTINCT FROM OLD.review_note
     OR NEW.reviewed_at IS DISTINCT FROM OLD.reviewed_at
     OR NEW.reviewed_by IS DISTINCT FROM OLD.reviewed_by THEN
    RAISE EXCEPTION 'Champ réservé à l''administration' USING ERRCODE = '42501';
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF NOT (
      (OLD.status = 'brouillon' AND NEW.status = 'soumis')
      OR (OLD.status = 'soumis' AND NEW.status = 'brouillon')
      OR (OLD.status = 'publie' AND NEW.status = 'brouillon')
    ) THEN
      RAISE EXCEPTION 'Changement de statut non autorisé' USING ERRCODE = '42501';
    END IF;
    IF NEW.status = 'soumis' THEN
      NEW.submitted_at := now();
    END IF;
    IF OLD.status = 'publie' THEN
      NEW.published_at := NULL;
    END IF;
  END IF;

  IF OLD.status IN ('soumis', 'publie') AND NEW.status <> 'brouillon'
     AND (NEW.name, NEW.generic_name, NEW.dosage, NEW.form, NEW.presentation, NEW.manufacturer,
          NEW.distributor, NEW.reference, NEW.version, NEW.image_url)
     IS DISTINCT FROM
         (OLD.name, OLD.generic_name, OLD.dosage, OLD.form, OLD.presentation, OLD.manufacturer,
          OLD.distributor, OLD.reference, OLD.version, OLD.image_url) THEN
    RAISE EXCEPTION 'Médicament verrouillé : repassez-le en brouillon pour le modifier' USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS medicines_guard ON public.medicines;
CREATE TRIGGER medicines_guard
BEFORE INSERT OR UPDATE ON public.medicines
FOR EACH ROW EXECUTE FUNCTION public.medicines_guard();

CREATE OR REPLACE FUNCTION public.notices_guard()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_medicine uuid := CASE WHEN TG_OP = 'DELETE' THEN OLD.medicine_id ELSE NEW.medicine_id END;
BEGIN
  IF public.is_trusted_context() OR public.is_admin() THEN
    RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
  END IF;
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;
  IF EXISTS (SELECT 1 FROM public.medicines WHERE id = v_medicine AND status IN ('soumis', 'publie')) THEN
    RAISE EXCEPTION 'Notice verrouillée : repassez le médicament en brouillon pour la modifier' USING ERRCODE = '42501';
  END IF;
  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$$;

DROP TRIGGER IF EXISTS notices_guard ON public.notices;
CREATE TRIGGER notices_guard
BEFORE INSERT OR UPDATE OR DELETE ON public.notices
FOR EACH ROW EXECUTE FUNCTION public.notices_guard();

CREATE OR REPLACE FUNCTION public.admin_review_medicine(
  _medicine uuid, _decision text, _note text DEFAULT '', _version text DEFAULT NULL
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor uuid := auth.uid();
  v_status public.medicine_status;
  v_version text;
  v_note text := left(coalesce(_note, ''), 1000);
BEGIN
  IF v_actor IS NULL OR NOT public.has_role(v_actor, 'admin') THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
  IF _decision NOT IN ('publie', 'refuse') THEN
    RAISE EXCEPTION 'invalid_decision' USING ERRCODE = '22023';
  END IF;

  SELECT status, version INTO v_status, v_version FROM public.medicines WHERE id = _medicine FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'not_found' USING ERRCODE = 'P0002';
  END IF;
  IF v_status <> 'soumis' THEN
    RAISE EXCEPTION 'not_submitted' USING ERRCODE = '42501';
  END IF;

  IF _decision = 'publie' THEN
    v_version := coalesce(nullif(left(_version, 20), ''), v_version);
    UPDATE public.medicines
    SET status = 'publie', published_at = now(), version = v_version,
        review_note = v_note, reviewed_at = now(), reviewed_by = v_actor
    WHERE id = _medicine;
    UPDATE public.notices SET is_published = true WHERE medicine_id = _medicine;
    INSERT INTO public.notice_versions (medicine_id, version, snapshot, note, created_by)
    SELECT _medicine, v_version,
      jsonb_build_object(
        'medicine', (SELECT to_jsonb(m) - 'owner_id' FROM public.medicines m WHERE m.id = _medicine),
        'notices', coalesce((SELECT jsonb_agg(to_jsonb(n) ORDER BY n.language) FROM public.notices n WHERE n.medicine_id = _medicine), '[]'::jsonb)
      ),
      v_note, v_actor;
  ELSE
    IF length(trim(v_note)) = 0 THEN
      RAISE EXCEPTION 'note_required' USING ERRCODE = '22023';
    END IF;
    UPDATE public.medicines
    SET status = 'brouillon', review_note = v_note, reviewed_at = now(), reviewed_by = v_actor
    WHERE id = _medicine;
  END IF;

  PERFORM public.write_audit(CASE WHEN _decision = 'publie' THEN 'medicine_published' ELSE 'medicine_rejected' END,
    NULL, _medicine, jsonb_build_object('note', v_note, 'version', v_version));
END;
$$;
REVOKE ALL ON FUNCTION public.admin_review_medicine(uuid, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_review_medicine(uuid, text, text, text) TO authenticated;

-- Version snapshots are written by admin_review_medicine() only.
REVOKE INSERT ON public.notice_versions FROM authenticated;
DROP POLICY IF EXISTS notice_versions_owner_insert ON public.notice_versions;

-- -----------------------------------------------------------------------------
-- 9. Suspended or pending accounts lose every write (E1).
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS medicines_owner_update ON public.medicines;
CREATE POLICY medicines_owner_update ON public.medicines
FOR UPDATE TO authenticated
USING ((owner_id = auth.uid() AND public.can_manage_medicines(auth.uid())) OR public.is_admin())
WITH CHECK ((owner_id = auth.uid() AND public.can_manage_medicines(auth.uid())) OR public.is_admin());

DROP POLICY IF EXISTS medicines_owner_delete ON public.medicines;
CREATE POLICY medicines_owner_delete ON public.medicines
FOR DELETE TO authenticated
USING ((owner_id = auth.uid() AND public.can_manage_medicines(auth.uid())) OR public.is_admin());

DROP POLICY IF EXISTS notices_owner_update ON public.notices;
CREATE POLICY notices_owner_update ON public.notices
FOR UPDATE TO authenticated
USING (public.can_manage_medicines(auth.uid()) AND EXISTS (
  SELECT 1 FROM public.medicines m
  WHERE m.id = notices.medicine_id AND (m.owner_id = auth.uid() OR public.is_admin())))
WITH CHECK (public.can_manage_medicines(auth.uid()) AND EXISTS (
  SELECT 1 FROM public.medicines m
  WHERE m.id = notices.medicine_id AND (m.owner_id = auth.uid() OR public.is_admin())));

DROP POLICY IF EXISTS notices_owner_delete ON public.notices;
CREATE POLICY notices_owner_delete ON public.notices
FOR DELETE TO authenticated
USING (public.can_manage_medicines(auth.uid()) AND EXISTS (
  SELECT 1 FROM public.medicines m
  WHERE m.id = notices.medicine_id AND (m.owner_id = auth.uid() OR public.is_admin())));

-- Storage: only active accounts allowed to manage medicines can write images.
DROP POLICY IF EXISTS "medicine_images_owner_insert" ON storage.objects;
CREATE POLICY "medicine_images_owner_insert" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'medicine-images'
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND public.can_manage_medicines(auth.uid()));

DROP POLICY IF EXISTS "medicine_images_owner_update" ON storage.objects;
CREATE POLICY "medicine_images_owner_update" ON storage.objects
FOR UPDATE TO authenticated
USING (bucket_id = 'medicine-images'
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND public.can_manage_medicines(auth.uid()))
WITH CHECK (bucket_id = 'medicine-images'
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND public.can_manage_medicines(auth.uid()));

DROP POLICY IF EXISTS "medicine_images_owner_delete" ON storage.objects;
CREATE POLICY "medicine_images_owner_delete" ON storage.objects
FOR DELETE TO authenticated
USING (bucket_id = 'medicine-images'
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND public.can_manage_medicines(auth.uid()));

-- Bucket limits enforced by Storage itself, not only by the browser (M2).
-- Isolated so a missing privilege on storage.buckets cannot cancel the rest.
DO $$
BEGIN
  UPDATE storage.buckets
  SET public = false,
      file_size_limit = 5242880,
      allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp']
  WHERE id = 'medicine-images';
EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'storage.buckets not updated: set the limits in the Storage dashboard (see docs/SECURITE.md)';
END $$;

-- Structured posology ("Votre journée") and audio notice, per language.
-- All new columns are optional: a notice without them keeps showing its
-- free-text posology exactly as before.

ALTER TABLE public.notices
  ADD COLUMN IF NOT EXISTS dose_morning smallint,
  ADD COLUMN IF NOT EXISTS dose_noon smallint,
  ADD COLUMN IF NOT EXISTS dose_evening smallint,
  ADD COLUMN IF NOT EXISTS dose_unit text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS min_interval_hours smallint,
  ADD COLUMN IF NOT EXISTS max_per_day smallint,
  ADD COLUMN IF NOT EXISTS intake_note text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS audio_url text;

ALTER TABLE public.notices DROP CONSTRAINT IF EXISTS notices_posology_ranges;
ALTER TABLE public.notices ADD CONSTRAINT notices_posology_ranges CHECK (
  (dose_morning IS NULL OR dose_morning BETWEEN 0 AND 6)
  AND (dose_noon IS NULL OR dose_noon BETWEEN 0 AND 6)
  AND (dose_evening IS NULL OR dose_evening BETWEEN 0 AND 6)
  AND (min_interval_hours IS NULL OR min_interval_hours BETWEEN 1 AND 48)
  AND (max_per_day IS NULL OR max_per_day BETWEEN 1 AND 24)
  AND char_length(dose_unit) <= 60
  AND char_length(intake_note) <= 300
);

-- Media links must be https (no javascript:, data: or plain http).
ALTER TABLE public.notices DROP CONSTRAINT IF EXISTS notices_media_https;
ALTER TABLE public.notices ADD CONSTRAINT notices_media_https CHECK (
  (audio_url IS NULL OR (audio_url ~ '^https://' AND char_length(audio_url) <= 600))
  AND (video_url IS NULL OR video_url = '' OR (video_url ~ '^https://' AND char_length(video_url) <= 600))
) NOT VALID;

-- -----------------------------------------------------------------------------
-- Compte démo : son mot de passe a été affiché publiquement. On le suspend et
-- on lui retire ses rôles (le supprimer ensuite dans Authentication › Users).
-- -----------------------------------------------------------------------------
UPDATE public.profiles SET account_status = 'suspendu'
WHERE lower(email) = 'demo@noticemed.app';
DELETE FROM public.user_roles
WHERE user_id IN (SELECT id FROM public.profiles WHERE lower(email) = 'demo@noticemed.app');

COMMIT;

-- -----------------------------------------------------------------------------
-- Vérifications (lecture seule) : regardez les résultats.
-- -----------------------------------------------------------------------------
-- 1. Il doit rester au moins un admin ACTIF :
SELECT p.email, p.account_status
FROM public.user_roles r JOIN public.profiles p ON p.id = r.user_id
WHERE r.role = 'admin';

-- 2. Ce que le compte démo a publié (à dépublier si besoin) :
SELECT m.name, m.token, m.status
FROM public.medicines m JOIN auth.users u ON u.id = m.owner_id
WHERE lower(u.email) = 'demo@noticemed.app';
