# Connexion FEBACO harmonisée — 24 novembre 2026

Statut : **développé et vérifié localement**, non publié. Cible : `data/monosport/febaco-managment`, base `47f8f00e74e4401cc1e41a275d87dbdf76f46966` avec travaux locaux préexistants préservés. Référence en lecture seule : `data/monosport/fevoco-managment`, branche `feature/competitions-fevoco`, SHA `2c437e30b21faf793f018b1084b1eaf644e9341f`. Les fichiers de connexion FEVOCO n'avaient pas de modification locale signalée par Git.

## Écarts relevés avant adaptation

FEVOCO utilise un grand logo centré sur fond clair, une présentation institutionnelle compacte, un panneau bleu nuit et un logo mobile de 240 px. FEBACO utilisait une photographie nationale sombre, un logo de 64 px et une petite marque mobile. Le formulaire et la signature DS Concept étaient déjà proches. FEVOCO distingue requête et redirection avec un verrou synchrone ; FEBACO n'avait qu'un état de chargement. Geist est chargé localement dans FEVOCO, alors que FEBACO ne rendait pas sa variable disponible sur cette page.

## Changements

- `app/login/login.module.css` : composition, proportions, logo, textes et responsive repris du module FEVOCO ; déclaration de police locale à la connexion. Aucun style global changé.
- `app/login/login-client.tsx` : logo FEBACO existant sur fond clair et sur mobile, textes basketball et fédération nationale, « Espace institutionnel », liens légaux et signature conservés. Verrou synchrone contre la double soumission ; états « Connexion en cours… » et « Redirection en cours… » ; erreurs génériques selon statut, annoncées par `role="alert"` et associées aux deux champs ; annonce du chargement par région live.
- `app/login/page.tsx`, `app/login/fonts/geist-latin.woff2` : même ressource Geist neutre que FEVOCO, utilisée uniquement sur la connexion via `next/font/local`. Pas de modification des polices des autres écrans.
- `scripts/verify-login-ui.cjs` : recette locale reproductible, sans nouvelle dépendance ; réutilise Playwright déjà installé dans FEVOCO en lecture seule. Preuves dans `connexion-preuves/`.

Le visuel institutionnel retenu est le logo FEBACO existant, sans le recréer. La photo nationale existante reste conservée dans les ressources mais n'est plus chargée par la page, conformément à la composition FEVOCO actuelle. Aucun logo, média ou texte volleyball n'est livré dans l'interface FEBACO. Les captures FEVOCO du dossier de preuves servent exclusivement à comparer les références et ne sont pas des ressources de l'application.

## Authentification préservée

Même `POST /api/auth/login`, même corps `{email,password}` et contrat `redirectTo`. Redirection prioritaire vers `/activation`, contrôle du paramètre `next` et destinations FEBACO conservés ; navigation par le routeur FEBACO conservée. Aucun changement dans API, proxy, cookies, sessions, droits, limitation de tentatives ou changement initial de mot de passe. Les erreurs serveur ne sont plus affichées telles quelles ; un message de service ne marque pas les identifiants comme incorrects.

L'affichage de la page ne déclenche aucune lecture d'acteurs, affiliations, licences ou source Google. Les pages `/confidentialite` et `/conditions-utilisation` existent et ont répondu HTTP 200 localement. Aucun lien d'inscription ou récupération ajouté.

## Vérifications exécutées

| Contrôle | Résultat |
|---|---|
| `npm.cmd run typecheck` | réussi |
| `npm.cmd run lint` | réussi ; dans ce dépôt cette commande appelle le contrôle TypeScript, sans linter distinct |
| `tsx --test tests/auth/security.test.ts tests/auth/guard.test.ts tests/auth/account-workflows.test.ts` via le binaire installé | 17 tests réussis, sans écriture Google |
| `npm.cmd run build` | réussi, compilation et vérification TypeScript comprises |
| `node scripts/verify-login-ui.cjs` | 11 scénarios réussis, aucune erreur JavaScript, aucune requête API inattendue |
| `git diff --check` sur les fichiers du lot | réussi |

Recette navigateur : page FEBACO issue du build final, formats 1440×1000, 768×1024, 390×844, 320×568 et 1024×600. Captures revues : aucun débordement horizontal ; sur petits écrans la page défile verticalement. Clavier : tabulation e-mail → mot de passe → afficher/masquer → soumission ; focus visible, commande de visibilité par Entrée, validation native des champs obligatoires. Soumission par Entrée, plusieurs événements simultanés limités à une requête, champs désactivés, rectangle du formulaire identique pendant la requête. Erreurs 401/400/503 et réseau simulées ; reprise du bouton et message accessible sans détail interne. Succès simulés : priorité activation, `next` interne, rejet de destination externe et destination serveur non autorisée, bouton verrouillé pendant la redirection.

La référence visuelle est le vrai composant FEVOCO rendu dans une fixture isolée, avec ses styles de connexion, la même fonte et la base CSS du build FEBACO ; `next/image` et `next/link` sont remplacés par des éléments HTML. Ses captures ne certifient pas le shell ni le serveur FEVOCO. Pour les redirections, le vrai composant client FEBACO est également isolé avec routeur simulé afin d'observer la phase et la destination sans ouvrir une session. La page FEBACO normale, les erreurs, le clavier et le responsive sont vérifiés sur le serveur Next local réel.

Toutes les réponses POST de connexion sont interceptées dans le navigateur. Aucun compte réel, cookie authentifié, succès de connexion réel, accès Google ou écriture Sheets/Drive n'a été testé. Les cookies et contrôles serveur sont couverts par les tests existants ; une recette authentifiée sur environnement autorisé reste nécessaire avant publication. Un seul serveur et un navigateur headless ont été utilisés, après le build ; arrêtés en fin de recette. Aucun commit, push ou déploiement.

## Captures et résultats

- [Ordinateur FEBACO](connexion-preuves/febaco-desktop.png)
- [Mobile FEBACO](connexion-preuves/febaco-mobile.png)
- [Petit mobile FEBACO](connexion-preuves/febaco-small-mobile.png)
- [Erreur simulée](connexion-preuves/febaco-error-mobile.png)
- [Redirection simulée](connexion-preuves/febaco-redirect-simulated.png)
- [Résultats détaillés](connexion-preuves/results.json)

Les champs présents dans les captures d'états utilisent uniquement une adresse `.invalid` et un mot de passe synthétique masqué.
