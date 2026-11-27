# Ouverture du formulaire acteur — référentiels

Base FEBACO locale `main`, SHA `47f8f00e74e4401cc1e41a275d87dbdf76f46966`, modifications antérieures conservées. FEVOCO en lecture seule, SHA `2c437e30b21faf793f018b1084b1eaf644e9341f`. README, architecture et modèle acteur relus ; aucune nouvelle consigne AGENTS applicable connue dans les chemins ciblés.

## Diagnostic comparé

FEVOCO charge `getActorSexes()` en parallèle des athlètes dans `app/athletes/page.tsx`, puis passe les sexes au formulaire via `AthletesClient`. Ces options sont disponibles avant le clic. Son chargement supplémentaire de clubs/saisons appartient à l'inscription coordonnée FEVOCO et n'est pas importé dans FEBACO.

FEBACO ouvrait déjà le panneau sans attendre une promesse, mais `ActorEditor.start()` déclenchait alors la lecture, effaçait ses référentiels et bloquait les sélecteurs/l'enregistrement. Chaque réouverture relançait la même lecture. L'API lisait également les quatre feuilles SEXES, SPECIALITES_MEDECINS, TYPES_AUTRES_ACTEURS et GRADES_ARBITRES même pour un athlète qui n'utilise que SEXES. Le délai observé n'est donc pas attribué sans preuve au rendu React ou au composant Sheet.

Boucle reproductible : `node scripts/verify-actor-reference-ui.cjs`. Avant correction : échec `0 !== 1`, aucun préchargement avant le clic. La recette retient artificiellement la réponse pour vérifier le parcours, sans prétendre mesurer une latence Google réelle. Hypothèses comparées : déclenchement tardif, feuilles inutiles, rendu du panneau bloqué par le réseau.

## Correction

- Préchargement dès que le composant connaît le droit d'édition existant, comme les options déjà fournies par la page FEVOCO.
- Requête unique en cours : un clic n'en déclenche pas une deuxième. Les options réussies sont conservées uniquement dans l'instance du formulaire ; une réouverture ne les efface ni ne les relit.
- Fermeture : la lecture peut finir en arrière-plan ; démontage, changement de famille ou perte du droit UI : annulation et abandon des options. Aucun cache partagé entre comptes, aucun stockage persistant ni données personnelles mises en cache.
- Premier clic avant la fin de la lecture : le panneau et les champs texte restent accessibles ; les sélecteurs nécessaires et l'enregistrement attendent les vraies options. Aucune valeur de démonstration ni contournement de validation. Erreur et réessai conservés.
- `GET /api/acteurs/referentiels?kind=…` lit seulement SEXES pour athlètes/coachs/officiels, SEXES et la feuille spécifique pour médecins/arbitres/autres. Sans `kind`, le contrat historique des quatre feuilles reste disponible. Un type invalide est refusé avant toute lecture.

Les contrôles de session, garde centrale, permissions, validation serveur et séparation identité/affiliation/licence restent inchangés. Les référentiels réussis ont la durée de vie du composant/page, comme les props FEVOCO ; un rechargement de page les recharge et les mutations continuent de revalider côté serveur. Aucune nouvelle orchestration ni lecture de population métier.

La réduction porte sur les feuilles demandées et les appels navigateur évités à la réouverture. Les appels HTTP Google physiques, CPU actif, attente réseau, durée réelle et coût Vercel ne sont pas mesurés par cette recette. Aucun gain Vercel revendiqué.

## Ajustement demandé pendant le lot

Dans la création d'athlète uniquement, la section Passeport et ses champs sont retirés du formulaire. Le titre de section « Complément » est masqué, tandis que le champ Observations reste affiché. Les informations de passeport existantes et leur édition ne sont pas supprimées ; aucune colonne, donnée historique ou autre famille n'est modifiée.

## Validation et livraison

- 35 tests ciblés réussis : API des référentiels (six familles, contrat historique, type invalide, absence de session, panne fournisseur masquée), acteurs, harmonisation, gardes et permissions. Adaptateurs simulés uniquement.
- `npm.cmd run typecheck` réussi ; `lint` est son alias. Build `npm.cmd run build -- --webpack` réussi : compilation, TypeScript, génération des 50 pages et traces. Exécution séquentielle avec plafond mémoire de processus 2048 Mo et réponses Google Fonts locales existantes ; aucun fichier de configuration changé, téléchargement réseau standard des polices non vérifié.
- La boucle initialement rouge passe : `node scripts/verify-actor-reference-ui.cjs`, deux scénarios sans erreur JavaScript. Réponse retenue avant le clic, ouverture et saisie pendant l'attente, enregistrement bloqué, lecture unique, conservation de la saisie, réouverture sans nouveau chargement, panne et réessai ; absence de Passeport et du titre Complément en création, Observations conservé. [Capture mobile et résultats](actor-reference-preuves/).
- `node scripts/verify-actors-ui.cjs` : 32 scénarios réussis sans erreur JavaScript sur les six familles, création/modification, erreurs, focus et doubles soumissions simulées.
- `git diff --check` et contrôle à blanc de l'inverse du patch réussis. Aucune instrumentation de débogage dans les sources.

Les essais navigateur ne mesurent pas un temps d'ouverture Google réel. Ils prouvent le déplacement du chargement, la déduplication, la réutilisation et le maintien des protections. Ni session réelle, ni mutation Google, ni déploiement vérifiés. **Non publié** : aucun commit, push ou déploiement.

[Diff isolé du lot](acteur-referentiels-lot.patch), [fichiers](acteur-referentiels-fichiers.txt), [statistiques](acteur-referentiels-diff-stat.txt), relatifs aux copies locales avant ce lot. Le test statique du référentiel Grade suit désormais le helper de sélection réel ; le test API exécute la route et vérifie les feuilles demandées.

Pour un retour arrière décidé ultérieurement, commencer par `git apply --reverse --check --ignore-whitespace docs/reprise-febaco-2026-11-24/acteur-referentiels-lot.patch`, puis tenir compte des évolutions ultérieures avant de l'inverser. Aucun retour arrière n'a été exécuté. Les lots précédents ne font pas partie de ce patch.
