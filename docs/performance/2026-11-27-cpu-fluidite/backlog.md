> Édition révalidée le 27 novembre 2026 : sources applicatives, 37 documents de référence et scripts historiques identiques à la base mesurée. Les mesures CPU ci-dessous restent celles du 26 novembre, non relancées ni présentées comme nouvelles. Les 11 groupes de contrôles et les neuf scénarios clients ont été rejoués le 27 ; voir [actualisation](actualisation.md). Aucun correctif applicatif.

# Lots proposés — aucune implémentation autorisée ici

Chaque lot doit être relu contre les empreintes de la composition d'étude. Aucun agent n'est attribué. Une source modifiée ensuite invalide les résultats qui la concernent ; reconstituer une comparaison équivalente avant d'annoncer un gain. Aucun lot ne nécessite d'écriture de migration de données pour démarrer.

## L1 — Orchestration et fluidité des relectures (premier recommandé)

- **Problème / preuve** : B+D, deux GET de liste/affiliations pour `focus` puis visible, tableau remasqué et snapshot de club temporairement retiré. Le contrat `--assert-direct` est rouge et reproductible.
- **Objectif** : une intention de relecture par reprise et contexte, différence explicite entre chargement initial et relecture ; sections indépendantes.
- **Fichiers** : `app/dashboard/athletes/page.tsx`, `components/dashboard/affiliations-panel.tsx`, `app/dashboard/athletes/[id]/page.tsx`. Ajouter un petit coordinateur partagé seulement si les responsabilités et consommateurs le justifient ; pas de cache global de données personnelles.
- **Adaptation prévue** : regrouper les signaux d'une même reprise, partager la requête déjà en cours compatible, traiter changement de saison/mutation comme invalidations explicites ; garder une relecture après mutation confirmée. Ne pas « résoudre » en retirant tous les refresh ou en accélérant une erreur.
- **Dépendances** : session/périmètre courant, événement de saison, signature d'affiliations ; étudier avant de maintenir le contenu si le contexte autorisé ne peut être prouvé. Aucun changement d'authentification/timeout nécessaire au volet de déduplication.
- **Invariants** : autorisation serveur à chaque requête réellement faite, perte de droit retire les données ; ne pas réutiliser une réponse de session précédente ; aucun statut de licence provisoire comme résultat métier.
- **Risques** : double événement dans la même tâche ou tâches séparées, mutation pendant demande en cours, annulation tardive, nouvelle saison, code partagé des autres acteurs. Ne pas masquer le coût d'une ancienne requête qui continue au serveur.
- **Tests** : initial lent, deux événements rapprochés, nouvel événement après fin, changement saison pendant réponse, 401/403/503, changement d'ID/session/périmètre, mutation et réponse perdue ; six familles si panneau partagé touché.
- **Sortie** : signal ciblé vert ; une demande compatible en vol sans perdre invalidation légitime, aucun vide prématuré, aucune régression d'autorisation et données principales stables selon contrat accepté. Observer aussi le vrai Next avant/après dans mêmes conditions.
- **Retour arrière** : patch incrémental de ces fichiers seulement, contexte vérifié, aucun reset de Login/territoire ; aucun rollback Sheets.

## L2 — Réduction du travail serveur individuel

- **Problème / preuve** : C+D, mappers hors acteur et comptage global avant sélection ; durées et compteurs dans `benchmark.json` / `work-counts.json`.
- **Objectif** : exécuter les transformations utiles au dossier et à la personne choisie, sans changer le contrat ni prétendre réduire Google.
- **Fichiers** : `lib/licences.ts::listAthleteLicences/getAthleteLicenceEligibility`, `lib/affiliations.ts::listAffiliations`, éventuellement helper temporel actuel. API historiques et références restent compatibles.
- **Adaptation prévue** : filtre brut par ID avant mapper ; index/compteur actif par athlète ou ciblage avant comptage tout en vérifiant toutes ses affiliations ; étudier jour unique par réponse et formateur réutilisé. Les prototypes prouvent une possibilité, pas une solution prête à coller.
- **Dépendances** : scope déjà appliqué par lecteur, acteurs, affiliations, saisons et numéros à vie ; doublons d'ID et ordre historiques. Ne pas filtrer les références de telle sorte que les diagnostics perdent un parent ou qu'un refus devienne un succès vide.
- **Invariants** : un athlète/saison, pas de réaffectation, même numéro avec zéros, unicité d'affiliation effective, liens historiques et erreurs ; défaut complet des autres usages.
- **Risques** : égalités de tri, alias, état inconnu, orphelin, historique contradictoire, minuit Kinshasa, multiples affiliations d'un même acteur dans des équipes différentes.
- **Tests** : 90 comparaisons existantes de l'étude puis compléments erreurs/alias/minuit/scopes ; neuf paires nouvelles sur la même base finale ; service réel, compteurs et octets distingués.
- **Sortie** : mêmes résultats/erreurs sur contrats retenus, transformations hors cible supprimées, coût local réduit sans régression de numéro/droits ; budgets de lectures inchangés explicitement si c'est le cas.
- **Retour arrière** : patch service ciblé et tests, sans donnée corrigée ni dépendance changée.

## L3 — Réduction du travail de synthèse serveur

- **Problème / preuve** : C+D, page club construit des DTO individuels et un résumé par équipe inutilisés ; 1 386 ms locaux sur fixture de 3 072 licences.
- **Objectif** : agrégateur dédié club/saison, paramètres/ref nécessaires seulement, réponse agrégée identique.
- **Fichiers** : `lib/licences.ts::athleteLicenceClubSummary`, API `view=summary`, tests des métriques ; ne pas modifier le lecteur détaillé par défaut.
- **Adaptation** : une passe/index de relations et compteurs ; remplacer `clubs.some` répété par index ; supprimer synthèse d'équipe inutilisée. Le tri actuel choisit implicitement une priorité historique en présence de doublons : l'exprimer et tester avant de le retirer.
- **Dépendances / invariants** : club historique et parent réels, sexes, saison, statut enregistré + affiliation effective, zéro pour clubs sans licence, `unresolved`, scope territorial. Numéro à vie et mutations inchangés.
- **Risques** : doublon athlète/saison, ordre de sélection, références manquantes, licence d'un autre club, totaux toutes saisons interprétés comme personnes uniques.
- **Tests / sortie** : comparaison complète de l'agrégat, vide/panne/scopes, neuf paires et baisse du travail mesurée ; aucune donnée individuelle introduite dans la réponse de synthèse.
- **Retour arrière** : fonction/projection et tests seulement ; pas de nouveau cache.

## L4 — Réduction des volumes et projection de liste

- **Problème / preuve** : D+C, route actuelle sans `view=table`, environ 1 Mo synthétique pour 1 024 lignes ; normalisation complète et tri client/serveur.
- **Objectif** : contrat explicitement demandé pour le tableau, conservant défaut et individuel complets.
- **Fichiers** : `app/api/athletes/route.ts`, mapper/projection dans `lib/actors.ts` si pertinent, `app/dashboard/athletes/page.tsx`, consommateurs mobiles/recherche/tri.
- **Adaptation** : définir la liste exacte de champs consommés (ID, nom et repli, avatar, sexe/âge/date, IDs national/FIBA, statut, numéro/état/saison, clé) ; opt-in `view=table`. Mesurer octets JSON, volume transféré réel séparé, et coût des transformations. Enlever un tri uniquement si ses consommateurs n'en dépendent pas.
- **Invariants** : aucune réduction silencieuse du GET par défaut ou individuel ; recherche licence et ID conservée ; pas de N+1 ; pas de récupération supplémentaire par ligne.
- **Risques / tests** : clients historiques, édition, champs mobiles, doublons/stabilité/zéros, filtre et pagination ; vérifier absence de requête additionnelle en filtrant localement.
- **Sortie** : consommateurs complets identiques, nouvelle projection conforme et plus légère mesurée ; aucun gain financier extrapolé.
- **Retour arrière** : retirer l'opt-in du seul consommateur puis projection après vérification des autres appelants.

## L5 — Réduction des appels externes et cohérence des lectures

- **Problème / preuve** : C+D, pending single/batch séparés, fresh rejoignant une lecture ordinaire, réinsertion après invalidation.
- **Objectif** : ne partager que des lectures compatibles et empêcher une reconstruction obsolète de repeupler le cache. Qualifier le gain d'appels sur vrais SDK simulés et ensuite observation passive autorisée.
- **Fichiers** : `lib/google-sheets.ts`, tests adaptés de regroupement/invalidation ; pas de hausse de TTL ni nouveau cache personnel. Référence COC C1/F1, batcher FEVOCO comme concepts, pas comme copie.
- **Adaptation** : clés explicites, générations par source et nettoyage conditionnel ; sémantique de fresh définie ; étude d'unifier single/batch et largeurs seulement lorsque contrats équivalents. Conserver la visibilité des erreurs, quotas et confirmations de mutation.
- **Dépendances** : classeurs réellement configurés, plages, lecteurs de scope, toutes mutations et écritures externes. Les purges FEBACO sont déjà par onglet ; ne pas proposer C2 comme si elles étaient globales.
- **Invariants** : pas de données de sécurité périmées, pas de cache partagé de résultats filtrés ; pas d'ancien résultat comme confirmation fraîche d'écriture ; aucune garantie multi-instance inventée.
- **Risques / tests** : froid/chaud/partiel, doublons, largeurs, erreurs par onglet, quota, lecture/écriture/invalidation croisées, deux instances, fresh et en-têtes, réponse perdue. Tester une lecture antérieure qui finit après une nouvelle.
- **Sortie** : reproductions de course corrigées et vérifications de droits intactes ; appels SDK simulés mesurés, effet Google réel encore à observer sans test de charge.
- **Retour arrière** : patch de cohérence ciblé ; ne jamais réintroduire un repli de sécurité pour revenir au comportement CPU ancien. Aucun rollback de donnée.

## S — Sécurité/fraîcheur, garde-fou transversal distinct

- **Problème** : proxy + garde + scope peuvent être coûteux mais sont obligatoires ; annuaire de 10 s et scope à reconstruire ont leur propre sémantique.
- **Preuves** : code, tests de résolution/session/autorisation et contexte réutilisé. Aucune attribution CPU de production à ces contrôles.
- **Préparation** : mesurer un jour leurs coûts avec adaptateurs simulés, vérifier la réutilisation du snapshot **dans la requête** déjà présente ; contrôler refus/panne/révocation avant tout changement des autres lots.
- **Fichiers concernés si étude prolongée** : `proxy.ts`, `lib/auth/*`, `lib/users/*` ; aucun changement de ces sources dans les premiers lots sans besoin démontré et validation dédiée.
- **Sortie** : contrôles inchangés et faux positifs de droits impossibles dans les scénarios retenus ; pas de TTL augmenté, pas de VIEWER transformé ADMIN ni de résultat fédéral réutilisé territorialement.
- **Retour arrière** : doit préserver les restrictions et fraîcheur les plus protectrices ; les restaurations globales depuis HEAD ne sont pas acceptables.

## Ordre recommandé et dépendances

1. L1, parce que le défaut de reprise est localisé, observable et testable sans décision métier.
2. L2, dans un lot distinct immédiatement ensuite : réduit le coût réel de chaque lecture restant nécessaire. Les prototypes peuvent guider les tests, pas tenir lieu de correctif livré.
3. L3 puis L4, pour distinguer coût de calcul et volume de réponse.
4. L5 après spécification complète de fresh et dépendances ; la course de cohérence peut justifier un correctif prioritaire dédié, mais ne doit pas gonfler L1.
5. S vérifie les invariants de chaque lot ; toute économie supposant des droits périmés est exclue.

Une recette authentifiée en environnement comparable avant L1 reste fortement recommandée pour corréler le mécanisme reproduit au symptôme exact du porteur. Elle n'est pas une décision métier, ni une permission d'écriture demandée ici.
