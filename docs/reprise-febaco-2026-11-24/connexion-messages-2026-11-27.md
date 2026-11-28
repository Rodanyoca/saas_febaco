# Connexion FEBACO — messages et états

Base : `livraison/febaco-harmonisation-l1-l5-20261127`, `f4fe125383d60af757809ddf93cd10bcb1375e4a`. Chemin vérifié : `C:/Projets/SNDS-RDC/data/monosport/febaco-managment`. Aucun AGENTS.md applicable trouvé. Changements locaux préexistants conservés : suppressions d'exemples d'environnement, workspace, debug et scripts locaux d'administration. Aucun commit, push ou déploiement autorisé pendant cette mission.

## Écart avant modification

| Étape | Constat du code | Adaptation retenue |
|---|---|---|
| Formulaire | Validation native, pas d'erreurs de champ personnalisées ; deux champs marqués invalides lors d'un 401 | Validation partagée client/serveur, messages près des champs ; refus d'identifiants annoncé dans une zone commune |
| Corps serveur | Lecture JSON bornée à 8 Kio ; type/présence/longueur vérifiés, format d'e-mail non vérifié | Conserver la borne et ajouter le format compatible avec `parseUser` |
| Normalisation | Trim d'e-mail à l'entrée, puis trim/minuscules dans le repository et la télémétrie | Expliciter la même normalisation sans modifier l'adresse visible ni le mot de passe |
| Source utilisateurs | Snapshot de USERS, USER_AUTORISATIONS et AUTH_TENTATIVES, erreur déjà renvoyée en 503 | Conserver cette lecture unique, code public de service indisponible, aucun détail source |
| Mot de passe | scrypt existant et hash factice promis une fois par module ; unknown/wrong ont le même 401 | Conserver les paramètres et le hash factice ; attendre sa préparation dans les deux chemins, une seule vérification par essai |
| Limitation | Dix échecs sur 30 minutes, blocage de 30 minutes et délai progressif ; blocage renvoyé comme identifiants invalides | Même règle et écritures, 429 distinct et Retry-After calculé depuis le blocage existant |
| Origine | 403 correct, mais classé comme identifiants invalides par le client | Refus de requête distinct, message public générique sans diagnostic de configuration |
| Réseau | Exception fetch classée « service » | Message réseau distinct, sans autre appel |
| Succès | Verrou de double soumission et état de redirection présents ; un 2xx mal formé peut néanmoins être pris pour un succès | Conserver le verrou et valider le contrat de succès avant navigation |
| Comptes/sessions | Statut actif, expiration d'accès temporaire, audit, session versionnée et activation obligatoires | Ne pas exposer de détail de compte ; conserver ces contrôles et les destinations existantes |

Trajet : `app/login/login-client.tsx` → POST `/api/auth/login` → `readAuthJson` → `getAuthenticationSnapshot`/repository → `verifyPassword` → tentatives/audit/mise à jour de dernière connexion → `createSession` → `postLoginRoute` → navigation client. Les cookies HttpOnly/SameSite/Secure et la résolution ultérieure des droits restent dans leurs modules actuels.

La validation utilisateur utilise `normalizeEmail` (trim/minuscules) et le format `^\S+@\S+\.\S+$`. Le client ne doit pas importer ce module utilisateur, qui dépend du hash Node ; le petit contrat de formulaire reprend uniquement ces conventions et sera testé contre elles. Aucun trim, changement de casse ou normalisation du mot de passe.

Le hash factice existant évite le raccourci sans scrypt pour une adresse inconnue. Une attente commune de sa promesse évitera également un raccourci évident lors de sa préparation à froid. Cela n'est pas une garantie de temps constant de toute la route : réseau, journaux et ordonnancement restent variables. Aucun délai artificiel nouveau ni benchmark de comptes réels.

## Recette prévue

Fixtures sur le vrai handler : validation, réponses publiques inconnue/mauvais mot de passe équivalentes, compte refusé, activation, limitation, pannes de source/configuration/session et erreur inattendue ; une lecture de snapshot par essai valide, aucune pour une saisie invalide. Tests du vrai scrypt sur une phrase synthétique avec espaces significatifs. Navigateur sur vrais composants et réponses simulées : erreurs de champ/communes, clavier, masquage, réseau, Retry-After, double soumission et verrou de redirection. Puis typage et build, successivement, sans écriture Google réelle.

## Implémenté

| Code public | HTTP | Message |
|---|---:|---|
| `INPUT_INVALID` | 400 | « Vérifiez les champs du formulaire. » et erreurs sûres près des champs : adresse vide, format invalide, mot de passe vide ou longueur dépassée |
| `INVALID_CREDENTIALS` | 401 | « Adresse e-mail ou mot de passe incorrect. Vérifiez votre saisie. » |
| `RATE_LIMITED` | 429 | « Trop de tentatives. Réessayez plus tard. » avec `Retry-After` et `retryAfterSeconds` uniquement si un délai positif est calculable |
| `AUTH_UNAVAILABLE` | 503 | « Le service de connexion est momentanément indisponible. Réessayez dans quelques instants. » |
| `INTERNAL_ERROR` | 500 | Même message de service public, code distinct pour erreur inattendue |
| `REQUEST_REJECTED` | 403 | Message public de service, sans révéler la configuration d'origine |
| Réseau client | Sans réponse HTTP | « Connexion impossible. Vérifiez votre connexion et réessayez. » |

Les erreurs de champ reprennent exactement « Saisissez votre adresse e-mail. », « Saisissez une adresse e-mail valide. », « Saisissez votre mot de passe. ». La longueur maximale existante du mot de passe (1 024 caractères à la connexion) est rejetée, jamais tronquée ; aucune contrainte d'inscription de 12 caractères n'est ajoutée au login. Une chaîne contenant seulement des espaces reste un mot de passe fourni et est vérifiée telle quelle.

L'adresse inconnue et le mauvais mot de passe produisent le même statut, le même code et **exactement le même corps**, sans champ supplémentaire ni cookie. Les comptes inactifs ou à accès temporaire expiré restent refusés génériquement, comme auparavant. Une identité correctement vérifiée avec changement obligatoire et accès temporaire valide est toujours dirigée vers `/activation`, prioritairement au paramètre `next`.

Le blocage reste fondé sur les observations persistantes et sur la même identité pseudonymisée. Les durées et le délai progressif restent inchangés ; le délai de reprise est calculé au moment de la réponse, après les écritures et l'attente, et non à partir d'une durée arbitraire. Le client affiche une **heure locale de reprise**, plutôt qu'un compte à rebours statique qui deviendrait faux avec le temps. En l'absence de délai fiable, il ne l'invente pas.

La destination est calculée avant la création du cookie, après les contrôles et écritures existants : une erreur inattendue de calcul de destination ne doit pas ouvrir de session dans une réponse d'erreur. Le chemin de succès normal et les paramètres du cookie restent inchangés.

Les erreurs de lecture du snapshot, de configuration, de persistance obligatoire ou de création de session ne deviennent pas des erreurs d'identifiants. Le diagnostic interne ne conserve que le code, l'étape et le `requestId` ; aucune exception brute, adresse, requête, mot de passe, token ou cookie n'est journalisé par la route. Le diagnostic temporaire `[DEBUG-login400]` est supprimé. L'audit existant, ses identifiants internes et ses pseudonymes sont conservés.

### Formulaire et design

La composition, les ressources FEBACO, polices, boutons, liens institutionnels et signature DS Concept sont conservés. Les emplacements d'erreur sont masqués lorsqu'ils sont vides. L'espacement normal entre le mot de passe et le bouton est de 20 px. Pendant une nouvelle tentative sans changement de saisie, l'ancien message est masqué mais conserve sa place pour éviter un déplacement au chargement. Les captures desktop, mobile et petit mobile ont été inspectées ; aucun débordement horizontal constaté dans le harnais.

Le formulaire utilise sa validation explicite (`noValidate`) pour garantir les messages français prévus. Chaque erreur de champ a un ID, `aria-describedby`, `aria-invalid` et une annonce ; le premier champ invalide reçoit le focus. Les refus d'identifiants sont dans une zone commune `role=alert`, sans marquer arbitrairement un champ invalide. L'adresse reste visible après échec. Modifier une saisie efface son erreur obsolète et le message commun.

Une exception de fetch est distinguée d'une réponse HTTP de service. Un 2xx mal formé ou sans succès confirmé n'entraîne plus de redirection. Les destinations existantes sont conservées et les destinations externes, protocol-relative, avec barre inversée ou caractères de contrôle sont refusées. Le verrou synchrone empêche deux soumissions ; après réussite, bouton et champs restent verrouillés sur « Redirection en cours… ». Après erreur récupérable, le formulaire redevient utilisable. Aucun stockage local/session, aucune mise du mot de passe dans l'URL ou les logs.

### Fichiers

- `lib/auth/login-contract.ts` : messages, validation pure, normalisation, interprétation sûre des réponses et destinations.
- `app/api/auth/login/route.ts` : contrat, validation serveur, 429, classification interne et attente commune du hash factice déjà existant.
- `app/login/login-client.tsx` et `app/login/login.module.css` : erreurs accessibles, réseau, reprise fiable et présentation locale des messages.
- `tests/auth/login-messages.test.ts`, `tests/helpers/login-route.cjs` et `scripts/verify-login-messages-ui.cjs` : tests et harnais fermés.

Les modules de mot de passe, session/cookie, droits, tentatives, lecture Google des utilisateurs et fraîcheur de sécurité ne sont pas modifiés. Le même snapshot est demandé **une seule fois** par saisie valide ; aucune lecture pour une saisie invalide ou une origine refusée. Pas de requête préalable de vérification d'adresse, pas de données acteurs/affiliations/licences et aucun endpoint public nouveau. Aucun compte ou mot de passe stocké modifié. Les politiques et conditions d'utilisation ne sont pas rédigées ni modifiées.

## Vérifié localement

- Boucle rouge : le vrai handler retournait l'ancien 401 sans code ; le test d'équivalence et du message attendu échouait. Boucle verte après adaptation.
- **26 tests réussis** sur le nouveau contrat et les trois suites d'authentification existantes. Handler réel avec source utilisateur, scrypt du handler, sessions et écritures simulés ; vrai scrypt testé séparément avec espaces significatifs. Validation JSON/8 Kio, équivalence inconnue/mauvais mot de passe, normalisation, blocage/Retry-After, succès/activation, compte refusé, pannes et erreur inattendue, jetons de session/droits/révocation existants couverts. La création d'un cookie Next réel reste à vérifier en recette authentifiée.
- **16 scénarios navigateur réussis**, vrais composants et CSS : saisie vide/invalide sans appel, clavier/focus/masquage, identifiants, réseau, 503, 403, JSON incorrect, faux succès, délai 429, erreurs de champ serveur, triple scénario de redirection/double soumission, trois tailles d'écran. Aucun appel API hors `/api/auth/login`, aucune erreur JavaScript et aucun stockage local/session.
- Typage réussi (`npm.cmd run typecheck`). Le script lint du dépôt est un alias de ce même contrôle ; aucun lint distinct revendiqué. Diff de sources contrôlé sans erreur de whitespace.
- **Build final réussi**, sortie 0 : compilation Next.js 16.2.0, typage intégré et génération de 50 pages statiques. [Résultat persistant](connexion-messages-preuves/build-result.json). Le build utilise l'accès réseau autorisé pour les polices existantes, sans modification des ressources ni dépendances.

```powershell
node --import tsx --test --test-concurrency=1 tests/auth/login-messages.test.ts tests/auth/security.test.ts tests/auth/account-workflows.test.ts tests/auth/guard.test.ts
node --max-old-space-size=1024 scripts/verify-login-messages-ui.cjs
npm.cmd run typecheck
npm.cmd run build
```

Ces opérations lourdes sont exécutées successivement. Les preuves du navigateur sont dans [connexion-messages-preuves](connexion-messages-preuves/validation.json) et les captures [desktop](connexion-messages-preuves/desktop.png), [mobile](connexion-messages-preuves/mobile.png), [petit mobile](connexion-messages-preuves/small-mobile.png). Le serveur de fixture HTTP est fermé après la recette ; aucune connexion Next réelle n'y est simulée comme réussie. Le hash factice garde les paramètres scrypt existants et est créé une fois par module ; les deux chemins attendent sa préparation, puis exécutent chacun une vérification. Aucune nouvelle attente artificielle et aucune nouvelle lecture utilisateur ne sont ajoutées pour égaliser les réponses. Ce n'est pas une preuve expérimentale de temps constant ni une mesure CPU de production.

## Limites et recette réelle restante

Les cookies réels et le chemin Next complet avec un compte autorisé restent à observer manuellement en local : validation, échec récupérable, succès et première connexion. Ne pas multiplier les essais sur des comptes réels ou en production. Aucune donnée Google n'a été écrite pendant cette mission ; les écritures de tentatives/audit/dernière connexion ne sont exécutées que sur les adaptateurs simulés des tests. La limitation persistante conserve ses limites existantes de concurrence/non-atomicité Sheets ; elle n'est pas remplacée ni affaiblie.

**Non publié** : HEAD et branche conservés, aucun commit, push ou déploiement. Les changements locaux antérieurs restent présents et hors de cette mission.

## Ajustement d'espacement — 28 novembre 2026

La réservation vide permanente de 62 px, ajoutée au premier passage, créait un espace excessif sous les champs. Elle est retirée, ainsi que les lignes d'erreur vides. Aucun champ ni message n'est supprimé. Les erreurs occupent leur hauteur naturelle quand elles sont affichées ; le premier champ invalide reçoit le focus après le rendu pour suivre ce changement de géométrie.

Les 16 scénarios navigateur ont été rejoués : les trois tailles d'écran vérifient un écart champ/bouton de 20 px et le scénario de nouvelle tentative vérifie l'absence de contraction de la zone de message pendant le chargement. Les captures liées ci-dessus décrivent cette version compacte. Le backend et les règles de connexion ne changent pas dans cet ajustement.
