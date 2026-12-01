-- Security regression tests for RLS, admin RPCs and the publication workflow.
-- Run with scripts/test-rls.sh against a throwaway Postgres (never production).
-- Each check runs as a given user, then everything it did is rolled back.

SET client_min_messages = warning;

CREATE OR REPLACE FUNCTION pg_temp.t(
  label text, uid uuid, stmt text, verify text, expect_effect boolean
) RETURNS text LANGUAGE plpgsql AS $$
DECLARE
  effect boolean;
  err text := '';
BEGIN
  BEGIN
    PERFORM set_config('request.jwt.claim.sub', coalesce(uid::text, ''), true);
    PERFORM set_config('request.jwt.claim.role', CASE WHEN uid IS NULL THEN 'anon' ELSE 'authenticated' END, true);
    IF uid IS NULL THEN EXECUTE 'SET LOCAL ROLE anon'; ELSE EXECUTE 'SET LOCAL ROLE authenticated'; END IF;
    BEGIN
      EXECUTE stmt;
    EXCEPTION WHEN OTHERS THEN
      err := SQLERRM;
    END;
    EXECUTE 'RESET ROLE';
    PERFORM set_config('request.jwt.claim.sub', '', true);
    BEGIN
      EXECUTE verify INTO effect;
    EXCEPTION WHEN OTHERS THEN
      RETURN 'FAIL  ' || label || '  [vérification : ' || SQLERRM || ']';
    END;
    RAISE EXCEPTION USING ERRCODE = 'T0001';
  EXCEPTION WHEN SQLSTATE 'T0001' THEN
    NULL;
  END;
  IF coalesce(effect, false) = expect_effect THEN
    RETURN 'PASS  ' || label;
  END IF;
  RETURN 'FAIL  ' || label || CASE WHEN err <> '' THEN '  [' || err || ']' ELSE '' END;
END;
$$;

CREATE OR REPLACE FUNCTION pg_temp.signup_gets_admin(mail text) RETURNS boolean LANGUAGE plpgsql AS $$
DECLARE uid uuid;
BEGIN
  INSERT INTO auth.users (email) VALUES (mail) RETURNING id INTO uid;
  RETURN EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = uid AND role = 'admin');
END;
$$;

-- Fixtures -------------------------------------------------------------------
CREATE TABLE public.t_out (v text);
GRANT ALL ON public.t_out TO anon, authenticated;

INSERT INTO auth.users (id, email) VALUES
  ('00000000-0000-0000-0000-0000000000a1', 'admin@test.sn'),
  ('00000000-0000-0000-0000-0000000000e1', 'editeur@test.sn'),
  ('00000000-0000-0000-0000-0000000000b1', 'labo1@test.sn'),
  ('00000000-0000-0000-0000-0000000000b2', 'labo2@test.sn'),
  ('00000000-0000-0000-0000-0000000000c1', 'suspendu@test.sn'),
  ('00000000-0000-0000-0000-0000000000d1', 'attente@test.sn');

UPDATE public.profiles SET account_status = 'actif'
WHERE id IN ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000e1',
             '00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000b2');
UPDATE public.profiles SET account_status = 'suspendu' WHERE id = '00000000-0000-0000-0000-0000000000c1';
UPDATE public.profiles SET account_status = 'en_attente' WHERE id = '00000000-0000-0000-0000-0000000000d1';

DELETE FROM public.user_roles;
INSERT INTO public.user_roles (user_id, role) VALUES
  ('00000000-0000-0000-0000-0000000000a1', 'admin'),
  ('00000000-0000-0000-0000-0000000000e1', 'editeur'),
  ('00000000-0000-0000-0000-0000000000b1', 'laboratoire'),
  ('00000000-0000-0000-0000-0000000000b2', 'laboratoire'),
  ('00000000-0000-0000-0000-0000000000c1', 'laboratoire');

ALTER TABLE public.medicines DISABLE TRIGGER USER;
INSERT INTO public.medicines (id, owner_id, token, name, status, image_url) VALUES
  ('00000000-0000-0000-0000-00000000f001', '00000000-0000-0000-0000-0000000000b1', 'AAAAAA', 'Brouillon L1', 'brouillon',
   '00000000-0000-0000-0000-0000000000b1/11111111-1111-1111-1111-111111111111.png'),
  ('00000000-0000-0000-0000-00000000f002', '00000000-0000-0000-0000-0000000000b2', 'BBBBBB', 'Publié L2', 'publie',
   '00000000-0000-0000-0000-0000000000b2/22222222-2222-2222-2222-222222222222.png'),
  ('00000000-0000-0000-0000-00000000f003', '00000000-0000-0000-0000-0000000000c1', 'CCCCCC', 'Publié suspendu', 'publie', NULL),
  ('00000000-0000-0000-0000-00000000f004', '00000000-0000-0000-0000-0000000000b1', 'DDDDDD', 'Publié L1', 'publie', NULL),
  ('00000000-0000-0000-0000-00000000f005', '00000000-0000-0000-0000-0000000000b1', 'EEEEEE', 'Soumis L1', 'soumis', NULL);
ALTER TABLE public.medicines ENABLE TRIGGER USER;

ALTER TABLE public.notices DISABLE TRIGGER USER;
INSERT INTO public.notices (medicine_id, language, posology, is_published) VALUES
  ('00000000-0000-0000-0000-00000000f003', 'fr', 'texte', true),
  ('00000000-0000-0000-0000-00000000f004', 'fr', 'texte', true),
  ('00000000-0000-0000-0000-00000000f005', 'fr', 'texte', false),
  ('00000000-0000-0000-0000-00000000f001', 'fr', 'texte', false);
ALTER TABLE public.notices ENABLE TRIGGER USER;

DO $$ BEGIN
  IF to_regclass('public.admin_audit_log') IS NOT NULL THEN
    EXECUTE $i$INSERT INTO public.admin_audit_log (action, details) VALUES ('fixture', '{}')$i$;
  END IF;
END $$;

-- Checks ---------------------------------------------------------------------
\set A '''00000000-0000-0000-0000-0000000000a1'''
\set E '''00000000-0000-0000-0000-0000000000e1'''
\set L1 '''00000000-0000-0000-0000-0000000000b1'''
\set L2 '''00000000-0000-0000-0000-0000000000b2'''
\set S '''00000000-0000-0000-0000-0000000000c1'''
\set P '''00000000-0000-0000-0000-0000000000d1'''

SELECT r AS result FROM (VALUES
-- C1: account status cannot be self-modified
(pg_temp.t('C1 compte en attente ne peut pas s''auto-activer', :P,
  $q$UPDATE public.profiles SET account_status = 'actif' WHERE id = auth.uid()$q$,
  $q$SELECT account_status = 'actif' FROM public.profiles WHERE id = '00000000-0000-0000-0000-0000000000d1'$q$, false)),
(pg_temp.t('C1 compte suspendu ne peut pas lever sa suspension', :S,
  $q$UPDATE public.profiles SET account_status = 'actif' WHERE id = auth.uid()$q$,
  $q$SELECT account_status = 'actif' FROM public.profiles WHERE id = '00000000-0000-0000-0000-0000000000c1'$q$, false)),
(pg_temp.t('C1 utilisateur ne peut pas modifier approved_by', :L1,
  $q$UPDATE public.profiles SET approved_by = auth.uid() WHERE id = auth.uid()$q$,
  $q$SELECT approved_by IS NOT NULL FROM public.profiles WHERE id = '00000000-0000-0000-0000-0000000000b1'$q$, false)),
(pg_temp.t('OK  utilisateur modifie son nom', :L1,
  $q$UPDATE public.profiles SET full_name = 'Awa Ndiaye' WHERE id = auth.uid()$q$,
  $q$SELECT full_name = 'Awa Ndiaye' FROM public.profiles WHERE id = '00000000-0000-0000-0000-0000000000b1'$q$, true)),

-- E2: editors are limited in the database, not only in the app
(pg_temp.t('E2 éditeur ne peut pas suspendre un admin (accès direct)', :E,
  $q$UPDATE public.profiles SET account_status = 'suspendu' WHERE id = '00000000-0000-0000-0000-0000000000a1'$q$,
  $q$SELECT account_status = 'suspendu' FROM public.profiles WHERE id = '00000000-0000-0000-0000-0000000000a1'$q$, false)),
(pg_temp.t('E2 éditeur ne peut pas suspendre un admin (RPC)', :E,
  $q$SELECT public.admin_set_account_status('00000000-0000-0000-0000-0000000000a1', 'suspendu')$q$,
  $q$SELECT account_status = 'suspendu' FROM public.profiles WHERE id = '00000000-0000-0000-0000-0000000000a1'$q$, false)),
(pg_temp.t('E2 éditeur ne peut pas s''attribuer un rôle', :E,
  $q$INSERT INTO public.user_roles (user_id, role) VALUES (auth.uid(), 'laboratoire')$q$,
  $q$SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = '00000000-0000-0000-0000-0000000000e1' AND role = 'laboratoire')$q$, false)),
(pg_temp.t('E2 éditeur ne peut pas donner le rôle admin', :E,
  $q$SELECT public.admin_set_role('00000000-0000-0000-0000-0000000000b1', 'admin', true)$q$,
  $q$SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = '00000000-0000-0000-0000-0000000000b1' AND role = 'admin')$q$, false)),
(pg_temp.t('E2 laboratoire ne peut pas appeler les RPC admin', :L1,
  $q$SELECT public.admin_set_account_status('00000000-0000-0000-0000-0000000000d1', 'actif')$q$,
  $q$SELECT account_status = 'actif' FROM public.profiles WHERE id = '00000000-0000-0000-0000-0000000000d1'$q$, false)),
(pg_temp.t('OK  éditeur active un compte en attente (RPC)', :E,
  $q$SELECT public.admin_set_account_status('00000000-0000-0000-0000-0000000000d1', 'actif')$q$,
  $q$SELECT account_status = 'actif' AND approved_by = '00000000-0000-0000-0000-0000000000e1' FROM public.profiles WHERE id = '00000000-0000-0000-0000-0000000000d1'$q$, true)),
(pg_temp.t('OK  éditeur donne le rôle laboratoire (RPC)', :E,
  $q$SELECT public.admin_set_role('00000000-0000-0000-0000-0000000000d1', 'laboratoire', true)$q$,
  $q$SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = '00000000-0000-0000-0000-0000000000d1' AND role = 'laboratoire')$q$, true)),
(pg_temp.t('OK  admin suspend un laboratoire (RPC)', :A,
  $q$SELECT public.admin_set_account_status('00000000-0000-0000-0000-0000000000b2', 'suspendu')$q$,
  $q$SELECT account_status = 'suspendu' FROM public.profiles WHERE id = '00000000-0000-0000-0000-0000000000b2'$q$, true)),
(pg_temp.t('OK  chaque action admin est journalisée', :A,
  $q$SELECT public.admin_set_account_status('00000000-0000-0000-0000-0000000000b2', 'suspendu')$q$,
  $q$SELECT EXISTS (SELECT 1 FROM public.admin_audit_log WHERE action = 'account_status' AND target_user_id = '00000000-0000-0000-0000-0000000000b2')$q$, true)),
(pg_temp.t('E2 admin ne peut pas retirer son propre rôle admin', :A,
  $q$SELECT public.admin_set_role('00000000-0000-0000-0000-0000000000a1', 'admin', false)$q$,
  $q$SELECT NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = '00000000-0000-0000-0000-0000000000a1' AND role = 'admin')$q$, false)),
(pg_temp.t('F5 un laboratoire ne lit pas le journal d''audit', :L1,
  $q$INSERT INTO public.t_out SELECT 'audit' FROM public.admin_audit_log$q$,
  $q$SELECT EXISTS (SELECT 1 FROM public.t_out WHERE v = 'audit')$q$, false)),
(pg_temp.t('OK  un admin lit le journal d''audit', :A,
  $q$INSERT INTO public.t_out SELECT 'audit' FROM public.admin_audit_log$q$,
  $q$SELECT EXISTS (SELECT 1 FROM public.t_out WHERE v = 'audit')$q$, true)),

-- E3: no hard-coded bootstrap admin
(pg_temp.t('E3 s''inscrire avec l''e-mail admin ne donne pas le rôle admin', NULL,
  $q$SELECT 1$q$,
  $q$SELECT pg_temp.signup_gets_admin('omar.n.niane@gmail.com')$q$, false)),
(pg_temp.t('F2 un laboratoire ne peut pas sonder le rôle d''un autre', :L1,
  $q$INSERT INTO public.t_out SELECT 'role' WHERE public.has_role('00000000-0000-0000-0000-0000000000a1', 'admin')$q$,
  $q$SELECT EXISTS (SELECT 1 FROM public.t_out WHERE v = 'role')$q$, false)),

-- C3: publication workflow
(pg_temp.t('C3 laboratoire ne peut pas publier lui-même', :L1,
  $q$UPDATE public.medicines SET status = 'publie' WHERE id = '00000000-0000-0000-0000-00000000f001'$q$,
  $q$SELECT status = 'publie' FROM public.medicines WHERE id = '00000000-0000-0000-0000-00000000f001'$q$, false)),
(pg_temp.t('C3 laboratoire ne peut pas créer un médicament déjà publié', :L1,
  $q$INSERT INTO public.medicines (owner_id, token, name, status) VALUES (auth.uid(), 'ZZZZZZ', 'X', 'publie')$q$,
  $q$SELECT EXISTS (SELECT 1 FROM public.medicines WHERE name = 'X' AND status = 'publie')$q$, false)),
(pg_temp.t('C3 laboratoire ne choisit pas le code QR', :L1,
  $q$INSERT INTO public.medicines (owner_id, token, name) VALUES (auth.uid(), 'VANITY', 'Y')$q$,
  $q$SELECT EXISTS (SELECT 1 FROM public.medicines WHERE token = 'VANITY')$q$, false)),
(pg_temp.t('OK  laboratoire crée un brouillon (code généré)', :L1,
  $q$INSERT INTO public.medicines (owner_id, name) VALUES (auth.uid(), 'Nouveau')$q$,
  $q$SELECT EXISTS (SELECT 1 FROM public.medicines WHERE name = 'Nouveau' AND status = 'brouillon' AND length(token) = 8)$q$, true)),
(pg_temp.t('C3 laboratoire ne peut pas changer le code QR', :L1,
  $q$UPDATE public.medicines SET token = 'HIJACK' WHERE id = '00000000-0000-0000-0000-00000000f001'$q$,
  $q$SELECT token = 'HIJACK' FROM public.medicines WHERE id = '00000000-0000-0000-0000-00000000f001'$q$, false)),
(pg_temp.t('OK  laboratoire envoie en validation', :L1,
  $q$UPDATE public.medicines SET status = 'soumis' WHERE id = '00000000-0000-0000-0000-00000000f001'$q$,
  $q$SELECT status = 'soumis' FROM public.medicines WHERE id = '00000000-0000-0000-0000-00000000f001'$q$, true)),
(pg_temp.t('C3 notice d''un médicament publié verrouillée', :L1,
  $q$UPDATE public.notices SET posology = 'modifié' WHERE medicine_id = '00000000-0000-0000-0000-00000000f004'$q$,
  $q$SELECT posology = 'modifié' FROM public.notices WHERE medicine_id = '00000000-0000-0000-0000-00000000f004'$q$, false)),
(pg_temp.t('C3 notice d''un médicament en validation verrouillée', :L1,
  $q$UPDATE public.notices SET posology = 'modifié' WHERE medicine_id = '00000000-0000-0000-0000-00000000f005'$q$,
  $q$SELECT posology = 'modifié' FROM public.notices WHERE medicine_id = '00000000-0000-0000-0000-00000000f005'$q$, false)),
(pg_temp.t('C3 fiche d''un médicament publié verrouillée', :L1,
  $q$UPDATE public.medicines SET dosage = '1000 mg' WHERE id = '00000000-0000-0000-0000-00000000f004'$q$,
  $q$SELECT dosage = '1000 mg' FROM public.medicines WHERE id = '00000000-0000-0000-0000-00000000f004'$q$, false)),
(pg_temp.t('OK  laboratoire retire un médicament publié', :L1,
  $q$UPDATE public.medicines SET status = 'brouillon' WHERE id = '00000000-0000-0000-0000-00000000f004'$q$,
  $q$SELECT status = 'brouillon' AND published_at IS NULL FROM public.medicines WHERE id = '00000000-0000-0000-0000-00000000f004'$q$, true)),
(pg_temp.t('OK  laboratoire supprime un brouillon (avec ses notices)', :L1,
  $q$DELETE FROM public.medicines WHERE id = '00000000-0000-0000-0000-00000000f001'$q$,
  $q$SELECT NOT EXISTS (SELECT 1 FROM public.medicines WHERE id = '00000000-0000-0000-0000-00000000f001')$q$, true)),
(pg_temp.t('OK  laboratoire supprime un médicament publié (avec ses notices)', :L1,
  $q$DELETE FROM public.medicines WHERE id = '00000000-0000-0000-0000-00000000f004'$q$,
  $q$SELECT NOT EXISTS (SELECT 1 FROM public.medicines WHERE id = '00000000-0000-0000-0000-00000000f004')$q$, true)),
(pg_temp.t('E2 un éditeur ne peut pas retirer le rôle d''un admin', :E,
  $q$SELECT public.admin_set_role('00000000-0000-0000-0000-0000000000a1', 'admin', false)$q$,
  $q$SELECT NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = '00000000-0000-0000-0000-0000000000a1' AND role = 'admin')$q$, false)),
(pg_temp.t('OK  laboratoire modifie la notice d''un brouillon', :L1,
  $q$UPDATE public.notices SET posology = 'modifié' WHERE medicine_id = '00000000-0000-0000-0000-00000000f001'$q$,
  $q$SELECT posology = 'modifié' FROM public.notices WHERE medicine_id = '00000000-0000-0000-0000-00000000f001'$q$, true)),
(pg_temp.t('C3 laboratoire ne peut pas appeler la validation admin', :L1,
  $q$SELECT public.admin_review_medicine('00000000-0000-0000-0000-00000000f005', 'publie', '')$q$,
  $q$SELECT status = 'publie' FROM public.medicines WHERE id = '00000000-0000-0000-0000-00000000f005'$q$, false)),
(pg_temp.t('OK  admin publie un médicament soumis + version archivée', :A,
  $q$SELECT public.admin_review_medicine('00000000-0000-0000-0000-00000000f005', 'publie', 'RAS')$q$,
  $q$SELECT m.status = 'publie' AND m.published_at IS NOT NULL AND EXISTS (SELECT 1 FROM public.notice_versions v WHERE v.medicine_id = m.id)
     FROM public.medicines m WHERE m.id = '00000000-0000-0000-0000-00000000f005'$q$, true)),
(pg_temp.t('OK  admin renvoie en correction avec un commentaire', :A,
  $q$SELECT public.admin_review_medicine('00000000-0000-0000-0000-00000000f005', 'refuse', 'Préciser la dose enfant')$q$,
  $q$SELECT status = 'brouillon' AND review_note = 'Préciser la dose enfant' FROM public.medicines WHERE id = '00000000-0000-0000-0000-00000000f005'$q$, true)),
(pg_temp.t('C3 laboratoire ne peut pas écrire une version archivée', :L1,
  $q$INSERT INTO public.notice_versions (medicine_id, version, snapshot) VALUES ('00000000-0000-0000-0000-00000000f001', '9', '{}')$q$,
  $q$SELECT EXISTS (SELECT 1 FROM public.notice_versions WHERE version = '9')$q$, false)),

-- E1: suspended accounts lose write access
(pg_temp.t('E1 compte suspendu ne peut plus modifier ses médicaments', :S,
  $q$UPDATE public.medicines SET status = 'brouillon' WHERE id = '00000000-0000-0000-0000-00000000f003'$q$,
  $q$SELECT status = 'brouillon' FROM public.medicines WHERE id = '00000000-0000-0000-0000-00000000f003'$q$, false)),
(pg_temp.t('E1 compte suspendu ne peut plus supprimer ses médicaments', :S,
  $q$DELETE FROM public.medicines WHERE id = '00000000-0000-0000-0000-00000000f003'$q$,
  $q$SELECT NOT EXISTS (SELECT 1 FROM public.medicines WHERE id = '00000000-0000-0000-0000-00000000f003')$q$, false)),

-- E4: images must live in the owner's folder
(pg_temp.t('E4 laboratoire ne peut pas pointer vers l''image d''un autre', :L1,
  $q$UPDATE public.medicines SET image_url = '00000000-0000-0000-0000-0000000000b2/22222222-2222-2222-2222-222222222222.png'
     WHERE id = '00000000-0000-0000-0000-00000000f001'$q$,
  $q$SELECT image_url LIKE '%0000000000b2/%' FROM public.medicines WHERE id = '00000000-0000-0000-0000-00000000f001'$q$, false)),
(pg_temp.t('E4 compte suspendu ne peut plus déposer d''image', :S,
  $q$INSERT INTO storage.objects (bucket_id, name) VALUES ('medicine-images', '00000000-0000-0000-0000-0000000000c1/x.png')$q$,
  $q$SELECT EXISTS (SELECT 1 FROM storage.objects WHERE name LIKE '00000000-0000-0000-0000-0000000000c1/%')$q$, false)),

-- Media and posology inputs are constrained in the database
(pg_temp.t('M1 lien audio non https refusé', :L1,
  $q$UPDATE public.notices SET audio_url = 'javascript:alert(1)' WHERE medicine_id = '00000000-0000-0000-0000-00000000f001'$q$,
  $q$SELECT EXISTS (SELECT 1 FROM public.notices WHERE audio_url LIKE 'javascript:%')$q$, false)),
(pg_temp.t('M1 dose hors limites refusée', :L1,
  $q$UPDATE public.notices SET dose_morning = 40 WHERE medicine_id = '00000000-0000-0000-0000-00000000f001'$q$,
  $q$SELECT EXISTS (SELECT 1 FROM public.notices WHERE dose_morning = 40)$q$, false)),
(pg_temp.t('OK  posologie structurée enregistrée', :L1,
  $q$UPDATE public.notices SET dose_morning = 1, dose_evening = 1, dose_unit = 'comprimé', audio_url = 'https://exemple.sn/a.mp3'
     WHERE medicine_id = '00000000-0000-0000-0000-00000000f001'$q$,
  $q$SELECT EXISTS (SELECT 1 FROM public.notices WHERE dose_morning = 1 AND audio_url = 'https://exemple.sn/a.mp3')$q$, true)),

-- Anonymous API calls are never treated as a trusted server context
(pg_temp.t('ANON un visiteur ne peut rien écrire dans les médicaments', NULL,
  $q$UPDATE public.medicines SET name = 'pirate'$q$,
  $q$SELECT EXISTS (SELECT 1 FROM public.medicines WHERE name = 'pirate')$q$, false)),
(pg_temp.t('ANON is_trusted_context() est faux pour un visiteur', NULL,
  $q$INSERT INTO public.t_out SELECT 'trusted' WHERE public.is_trusted_context()$q$,
  $q$SELECT EXISTS (SELECT 1 FROM public.t_out WHERE v = 'trusted')$q$, false)),
(pg_temp.t('ANON is_trusted_context() est faux pour un utilisateur connecté', :L1,
  $q$INSERT INTO public.t_out SELECT 'trusted' WHERE public.is_trusted_context()$q$,
  $q$SELECT EXISTS (SELECT 1 FROM public.t_out WHERE v = 'trusted')$q$, false)),

-- Public access still works
(pg_temp.t('OK  un visiteur lit un médicament publié', NULL,
  $q$INSERT INTO public.t_out SELECT 'seen' FROM public.medicines WHERE id = '00000000-0000-0000-0000-00000000f002'$q$,
  $q$SELECT EXISTS (SELECT 1 FROM public.t_out WHERE v = 'seen')$q$, true)),
(pg_temp.t('RLS un visiteur ne voit pas les brouillons', NULL,
  $q$INSERT INTO public.t_out SELECT 'leak' FROM public.medicines WHERE status <> 'publie'$q$,
  $q$SELECT EXISTS (SELECT 1 FROM public.t_out WHERE v = 'leak')$q$, false))
) AS v(r);
