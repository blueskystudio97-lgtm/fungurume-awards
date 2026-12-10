# FUNGURUME AWARDS — Site de vote & billetterie

React + Vite + Tailwind • Supabase (base, auth, storage, temps réel, Edge Functions) • CinetPay (Mobile Money).

## Pages
- `/` portail public : nominés, votes en direct, gala
- `/billet?t=...` billet PDF après paiement
- `/politiques` confidentialité, règlement des votes, paiement et billetterie, charte des nominés, sécurité et propriété intellectuelle
- `/admin` tableau de bord (nominés, catégories, finances, exports CSV/PDF)
- `/scanner` contrôle d'accès QR (connexion requise)

## Mise en route
1. **Supabase** : créez un projet, exécutez `supabase/schema.sql` dans l'éditeur SQL.
2. Créez vos comptes (Authentication > Users), **désactivez les inscriptions publiques**, puis ajoutez-les à la table `admins` (voir fin de `schema.sql`).
3. Copiez `.env.example` en `.env.local` et renseignez l'URL et la clé anon.
4. `npm install` puis `npm run dev`.
5. **Edge Functions** (Supabase CLI) :
   ```
   supabase link --project-ref VOTRE_PROJECT_REF
   supabase secrets set CINETPAY_API_KEY=... CINETPAY_SITE_ID=... PUBLIC_SITE_URL=https://fungurumeawards.cd
   supabase functions deploy init-vote-payment
   supabase functions deploy init-ticket-payment
   supabase functions deploy find-ticket
   supabase functions deploy cinetpay-webhook --no-verify-jwt
   ```
6. **Déploiement** : Vercel (`vercel --prod`) ou Netlify ; ajoutez les 2 variables `VITE_*` chez l'hébergeur. `vercel.json` / `netlify.toml` gèrent le routage SPA.
7. Domaine `fungurumeawards.cd` : Settings > Domains chez l'hébergeur, puis enregistrements DNS indiqués.

## Connexion administrateur Django liée à Supabase

Le dossier `django_admin/` fournit une interface Django qui accepte uniquement les comptes Supabase présents dans la table `admins` avec le rôle `admin`.

```powershell
cd django_admin
py -m pip install -r requirements.txt
$env:SUPABASE_URL="https://VOTRE_PROJECT_REF.supabase.co"
$env:SUPABASE_ANON_KEY="VOTRE_CLE_ANON_PUBLIQUE"
$env:DJANGO_SECRET_KEY="UNE_CLE_ALEATOIRE_LONGUE"
py manage.py migrate
py manage.py runserver
```

Ouvrez `http://127.0.0.1:8000/login/`. La connexion utilise les identifiants du même compte admin que le tableau de bord React, vérifiés directement via l'API Supabase. Ne mettez jamais la clé `service_role` dans ce dossier ou dans une variable côté navigateur.

## À vérifier avant l'ouverture des votes
- Votre compte CinetPay accepte bien le **USD** (billets) et le **CDF** (votes) en mobile money RDC.
- Faire un vote payant de test et un achat de billet de test de bout en bout.
- Ajouter vos nominés et catégories depuis `/admin`.

## Audit avant mise en ligne (guide des 20 vérifications)
Fait dans le code : titres et descriptions, aperçu de partage (Open Graph), robots.txt, sitemap.xml, pages privées en `noindex`, page 404, en-têtes de sécurité (HTTPS/HSTS), chargement différé des pages admin/scanner/billet, compression des photos à l'envoi, contrastes, anti-spam sur les paiements, export CSV protégé.

Reste à faire par vous :
- Politique de confidentialité et conditions générales de vente (billets, remboursement) : à faire rédiger ou valider avec vos informations réelles.
- Favicon : déposer votre logo seul (PNG carré 512 px) dans `public/` et mettre à jour la balise `<link rel="icon">` de `index.html`.
- Après la mise en ligne : tester le partage WhatsApp/Facebook, vérifier le HTTPS sur fungurumeawards.cd, soumettre `sitemap.xml` à Google Search Console.

## Connexion des votants (Google, Facebook, email)
Le compte est facultatif : on peut voter (gratuit ou payant) sans compte. Un votant connecté a simplement sa limite quotidienne contrôlée aussi par compte.
Dans Supabase > Authentication :
1. **Providers > Email** : activé. Gardez « Allow new users to sign up » sur ON.
2. **Providers > Google** : créez un identifiant OAuth sur console.cloud.google.com (type « Application Web »), collez Client ID et Secret dans Supabase, et ajoutez l'URL de rappel indiquée par Supabase dans les « URI de redirection autorisés ».
3. **Providers > Facebook** : créez une application sur developers.facebook.com, activez « Facebook Login », collez App ID et Secret dans Supabase, ajoutez l'URL de rappel Supabase. Meta demande une URL de politique de confidentialité : `https://fungurumeawards.cd/politiques#confidentialite`. L'application doit passer en mode « Live » pour que le public puisse se connecter.
4. **URL Configuration** : Site URL = `https://fungurumeawards.cd`, et ajoutez `https://fungurumeawards.cd/**` ainsi que `http://localhost:5173/**` aux Redirect URLs.
5. **Emails** : le service d'email intégré de Supabase est limité à quelques messages par heure. Pour un lancement public, configurez votre propre service d'envoi (SMTP) dans Project Settings > Auth.
Si vous aviez déjà exécuté `schema.sql`, exécutez aussi `supabase/migration_comptes_votants.sql`, puis redéployez `init-vote-payment`.

Si `schema.sql` était déjà exécuté, lancez aussi `supabase/migration_billet_perdu.sql` et déployez `find-ticket`.
