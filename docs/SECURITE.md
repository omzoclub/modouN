# Sécurité — comptes, rôles et administration

Ce document accompagne la migration `supabase/migrations/20261201130000_security_hardening.sql`
(audit du 01/12/2026, constats C1, C2, C3, C4, E1, E2, E3, E4, E7, F2, F5).

## Ce qui change

| Sujet | Avant | Après |
| --- | --- | --- |
| Statut de compte | Chaque utilisateur pouvait passer son propre compte en `actif` via l'API | Seuls `full_name`, `organization`, `job_title`, `phone` sont modifiables par l'utilisateur ; le statut passe par `admin_set_account_status()` |
| Rôles | Restrictions de l'éditeur seulement dans le code serveur | Aucune écriture directe sur `user_roles` ; `admin_set_role()` applique les règles en base |
| Admin initial | E-mail codé en dur, rôle donné dès l'inscription | Supprimé ; premier admin attribué à la main (voir plus bas) |
| Rôle d'un compte suspendu | Un admin ou un laboratoire suspendu gardait ses droits d'écriture | Un rôle ne compte que si le compte est `actif` |
| Publication | Le laboratoire publiait lui-même | `brouillon → soumis` par le laboratoire, `soumis → publie` par un admin via `admin_review_medicine()` |
| Contenu publié | Modifiable à tout moment | Fiche et notices verrouillées en `soumis` et `publie` ; il faut dépublier, corriger, renvoyer en validation |
| Code QR | Choisi par le navigateur (`Math.random`) | Généré par la base, 8 caractères, non modifiable par le laboratoire |
| Images | Chemin libre, signé avec la clé `service_role` | Chemin imposé `<owner_id>/<uuid>.(jpg|jpeg|png|webp)` ; bucket limité à 5 Mo et 3 types |
| Traçabilité | Aucune | Table `admin_audit_log`, page « Journal » réservée aux admins |
| Connexion | Compte démo public, messages d'erreur révélant les comptes, pas de mot de passe oublié | Compte démo retiré, messages neutres, réinitialisation par e-mail, mots de passe de 12 caractères min. |
| Dépendances | TanStack Start 1.168 (XSS critique GHSA-qx66-fv34-fjm8) | TanStack Start 1.170.0 |
| En-têtes HTTP | Aucun | HSTS, nosniff, Referrer-Policy, Permissions-Policy, CSP `frame-ancestors` |

## Déploiement, dans cet ordre

1. **Sauvegarder la base** (Supabase › Database › Backups) avant toute chose.
2. **Appliquer la migration** : elle est versionnée dans `supabase/migrations/`. Si Lovable ne
   l'applique pas automatiquement, la coller dans Supabase › SQL Editor et l'exécuter.
3. **Vérifier qu'au moins un admin actif existe** (SQL Editor) :

   ```sql
   SELECT p.email, p.account_status
   FROM public.user_roles r JOIN public.profiles p ON p.id = r.user_id
   WHERE r.role = 'admin';
   ```

   Aucun résultat, ou statut différent de `actif` ? Attribuer le rôle une seule fois :

   ```sql
   UPDATE public.profiles SET account_status = 'actif', approved_at = now()
   WHERE email = 'adresse.de.l.admin@exemple.sn';
   INSERT INTO public.user_roles (user_id, role)
   SELECT id, 'admin' FROM public.profiles WHERE email = 'adresse.de.l.admin@exemple.sn'
   ON CONFLICT DO NOTHING;
   ```

4. **Neutraliser le compte démo** dont le mot de passe a été publié sur la page de connexion :

   ```sql
   UPDATE public.profiles SET account_status = 'suspendu'
   WHERE email = 'demo@noticemed.app';
   DELETE FROM public.user_roles
   WHERE user_id = (SELECT id FROM public.profiles WHERE email = 'demo@noticemed.app');
   ```

   Puis le supprimer dans Authentication › Users. Vérifier aussi qu'il n'a rien publié :
   `SELECT name, token, status FROM public.medicines WHERE owner_id = (SELECT id FROM auth.users WHERE email = 'demo@noticemed.app');`

5. **Réglages Supabase Auth** (Authentication › Settings / Policies) :
   - Confirm email : **activé**.
   - Minimum password length : **12** ; exigences : minuscules, majuscules, chiffres.
   - Leaked password protection : **activé** (si disponible sur votre offre).
   - Redirect URLs : ajouter `https://<votre-domaine>/reinitialiser-mot-de-passe` et `https://<votre-domaine>/auth`.
   - Rate limits : laisser les valeurs par défaut ou les réduire (inscriptions et e-mails).
6. **Storage** : si le message `storage.buckets not updated` apparaît pendant la migration,
   régler le bucket `medicine-images` à la main : privé, 5 Mo, types `image/jpeg`, `image/png`, `image/webp`.
7. **Déployer le code** de la branche `securite/auth-admin`.

## Après le déploiement

- Les médicaments déjà publiés restent publiés. Pour les modifier, le laboratoire les dépublie,
  les corrige et les renvoie en validation.
- La contrainte sur les chemins d'image est `NOT VALID` : les anciennes lignes ne sont pas
  vérifiées, seules les nouvelles écritures le sont. Après nettoyage éventuel :
  `ALTER TABLE public.medicines VALIDATE CONSTRAINT medicines_image_path_owner;`
- Admins : la file « Validation » liste les notices à examiner ; « Journal » trace chaque
  changement de statut, de rôle et chaque décision de publication.

## Tester les règles d'accès

Les 45 scénarios (attaques et usages normaux, par rôle) se rejouent sur un Postgres jetable :

```bash
PGHOST=/chemin/socket PGUSER=postgres scripts/test-rls.sh
```

`supabase/tests/00_supabase_stub.sql` simule `auth`, `storage` et les rôles Supabase.
Ne jamais lancer ces fichiers sur le vrai projet.

## Restant à faire (hors de ce lot)

- **MFA obligatoire pour les admins et éditeurs** (TOTP Supabase) : il faut d'abord un écran
  d'enrôlement, puis exiger `aal2` dans `has_role()` pour `admin` et `editeur`.
- **CSP complète des scripts** : nécessite des nonces côté SSR TanStack Start.
- **Scans anonymes illimités** (E6), **statistiques tronquées à 1 000 lignes** (E5),
  **zod 3 → 4** (M4) : prévus dans le lot « robustesse ».
- Le fichier `.env` versionné ne contient que des clés publiques ; ne jamais y ajouter
  `SUPABASE_SERVICE_ROLE_KEY`.
