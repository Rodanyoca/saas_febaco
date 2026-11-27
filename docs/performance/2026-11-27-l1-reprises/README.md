# L1 — reprise des chargements Athlètes et Affiliations

Suite autorisée par « la suite » après l'étude CPU/fluidité. Base FEBACO `main`, `47f8f00e74e4401cc1e41a275d87dbdf76f46966`, avec les évolutions locales préexistantes conservées. Références et empreintes : étude du [27 novembre](../2026-11-27-cpu-fluidite/README.md). FEVOCO et COC restent en lecture seule.

## Développé

- `lib/resume-refresh.ts` regroupe focus et visibilité en une intention pendant une fenêtre de 100 ms. Cette fenêtre concerne uniquement les événements navigateur : aucun timeout de service ne change. Une lecture compatible déjà en cours n'est pas annulée par un signal de reprise.
- `app/dashboard/athletes/page.tsx` utilise ce coordinateur pour les reprises. Les changements de saison et leur BroadcastChannel annulent la reprise planifiée et provoquent toujours leur propre lecture. Le texte distingue chargement initial et actualisation.
- `components/dashboard/affiliations-panel.tsx` applique le même mécanisme pour les quatre familles consommatrices : athlètes, coaches, médecins et officiels. Lecture manuelle et confirmation de mutation restent explicites et annulent une reprise planifiée.
- `tests/resume-refresh.test.ts` couvre deux événements dans des tâches distinctes, reprise ultérieure, lecture en cours, annulation et démontage.

Le coordinateur ne conserve aucun résultat ni droit. Les autorisations serveur, sessions, saisons, règles d'affiliation et numéro de licence à vie restent inchangés. L'historique des licences n'est pas rechargé lorsque la signature finale des affiliations est identique.

## Limite volontaire de L1

Le tableau et le résumé territorial restent masqués pendant la vérification : aucune garantie existante du contexte client ne permet d'afficher les données précédentes comme toujours autorisées. Ce lot réduit les relectures redondantes ; il ne promet pas la disparition de tout masquage. La séparation des données secondaires de la fiche reste celle du code existant. Un maintien des données pendant rafraîchissement exigerait une garantie explicite de session/périmètre ; aucun cache personnel n'est ajouté pour le simuler.

## Vérifié localement

- Boucle rouge avant modification : neuf scénarios collectés, assertion `REFRESH_DUPLIQUE` en échec ; preuves dans `browser-before`.
- Boucle verte après modification : neuf scénarios, aucune erreur JavaScript ; exactement **un GET Athlètes au lieu de deux** et **un GET Affiliations au lieu de deux** pour focus puis visibilité espacés de 30 ms. Aucune nouvelle lecture d'historique si la signature reste identique. Le script exige exactement un appel, pas seulement au maximum un.
- 19 tests ciblés réussis : coordinateur, synthèse du profil, règles d'affiliation active et interfaces des historiques d'acteurs.
- Typage réussi ; le script lint du dépôt est un alias de ce contrôle, pas un lint supplémentaire.
- Build final réussi : compilation, typage intégré, génération des 50 pages statiques et finalisation Next.js 16.2.0. Une invocation antérieure a été interrompue avant compilation pour séquencer les opérations ; deux builds complets ont ensuite réussi, le dernier portant sur le diff final.

Commandes : `node --import tsx --test tests/resume-refresh.test.ts tests/athlete-profile-presentation.test.ts tests/affiliation-active-unique.test.ts tests/actor-detail-licences.test.ts`, `node --max-old-space-size=1024 docs/performance/2026-11-27-l1-reprises/browser.cjs --assert-direct`, `npm.cmd run typecheck`, `npm.cmd run build`.

Le navigateur charge les vrais composants avec réponses synthétiques et réseau externe interdit. Aucune connexion réelle, aucune mutation Google, aucun benchmark CPU nouveau et aucune économie Vercel revendiquée. Le retour réel Next, les comptes territoriaux/révocations et la navigation mobile authentifiée restent à observer selon la recette de l'étude. Les quatre familles partagent le même panneau ; seule l'intégration athlète a été parcourue dans le navigateur de ce lot.

La classification historique `mainLoading` du harnais reconnaît « Chargement », pas le nouveau libellé « Actualisation » ; ses compteurs d'épisodes de rafraîchissement ne constituent donc pas une mesure comparative fiable après ce lot. Les assertions de requêtes et de contenu, les erreurs et les traces réseau restent exploitables. La preuve avant/après porte sur le nombre de GET dans le scénario contrôlé, pas sur un gain de temps ni sur la disparition du masquage.

## Diff et retour arrière

Sources applicatives du lot : les deux composants ci-dessus et le nouveau coordinateur. Aucun backend, login, territoire, configuration ni dépendance modifié. Les fichiers `*.before.txt` sont les copies locales exactes avant ce lot ; le patch incrémental du lot permet une revue séparée des modifications antérieures. Pour revenir en arrière, appliquer uniquement ce patch en sens inverse après contrôle du contexte ; ne pas restaurer ces fichiers depuis HEAD. Retirer le nouveau helper seulement après retrait de ses imports. Aucun retour arrière de classeur nécessaire.

Le contrôle `git apply --reverse --check docs/performance/2026-11-27-l1-reprises/lot.patch` réussit sans appliquer le retour arrière. `preservation.json` vérifie les empreintes des sources des trois dépôts : seuls les deux composants FEBACO et le helper sont différents de la base d'étude. Le nouveau test et cette documentation sont également propres au lot. Relecture React : abonnements et temporisateurs nettoyés au démontage, callback stabilisé du panneau, absence de nouvel effet dépendant de données métier, réponses obsolètes toujours protégées par annulation, annonce du chargement par `role="status"` conservée.

**Non publié** : aucun commit, push ou déploiement. L2 (filtres individuels serveur) reste un lot séparé, non implémenté ici.
