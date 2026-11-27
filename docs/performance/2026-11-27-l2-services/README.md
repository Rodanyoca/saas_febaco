# L2 — traitements individuels Affiliations et Licences

**Développé, vérifié localement, non publié.** Suite demandée après L1 ; aucun changement de donnée réelle, commit, push ou déploiement. Base : FEBACO `main`, `47f8f00e74e4401cc1e41a275d87dbdf76f46966`, avec les évolutions locales préexistantes et L1 conservés. Les copies `licences.before.txt` et `affiliations.before.txt` capturent la composition locale avant ce seul lot, pas HEAD. Les références FEVOCO et COC et leurs SHA sont ceux de l'[étude revalidée](../2026-11-27-cpu-fluidite/README.md), consultés en lecture seule.

## Adaptations et contrats

| Chemin | Adaptation | Invariants |
|---|---|---|
| `lib/licences.ts::listAthleteLicences` | Sélection des lignes brutes par `athleteId` avant `view` ; jour de Kinshasa calculé une fois après les lectures pour la réponse | DTO complet, références, résumés, ordre de tri, filtres combinés et contrôle territorial inchangés ; aucune projection implicite |
| `lib/licences.ts::getAthleteLicenceEligibility` | Sélection acteur/équipe avant enrichissement ; un comptage par acteur sur toutes ses affiliations disponibles, y compris les autres équipes ; même jour transmis au rendu d'une licence existante | Deux affiliations actives rendent toujours l'acteur inadmissible ; saison inconnue, erreurs de numéro à vie, candidat orphelin et permissions conservent leur comportement |
| `lib/affiliations.ts::listAffiliations` | Filtre brut de l'acteur avant mapper, pour les quatre familles prises en charge | Autres filtres et tri conservés ; IDs textuels et zéros initiaux conservés ; diagnostics des références manquantes inchangés |

Les lectures restent identiques : **10 lectures logiques** pour l'historique de licence et l'admissibilité ; **7** pour l'historique d'affiliation d'athlète. Les index et références sont encore globaux. Aucune plage, couche d'autorisation, session, TTL, invalidation ou politique de fraîcheur n'a changé. Les mutations, leur confirmation et les règles d'unicité par saison et de numéro FEBACO à vie ne sont pas réécrites. Le petit changement de signature de `activeAffiliation` garde le calcul du jour à l'appel pour les mutations existantes ; les lectures fournissent leur jour unique.

Le jour est un instantané **par réponse**, après les lectures, pas un cache entre requêtes. Une réponse traversant minuit n'attribue plus deux jours différents à ses lignes. Une nouvelle réponse après minuit réévalue normalement la validité. Ce comportement de cohérence est explicitement testé.

## Preuves locales

- `work-test.cjs --baseline` a échoué avant modification sur l'enrichissement hors acteur ; son résultat est conservé dans `mesures/work-baseline.json`. `work-test.cjs` est ensuite passé au vert.
- Sur 128 athlètes et 384 périodes : accès au nom **384 → 3** pour l'historique de licences, **768 → 6** pour l'historique d'affiliations ; constructions `Intl.DateTimeFormat` **384 → 1** pour les licences et **769 → 1** pour l'admissibilité individuelle. Compteurs instrumentés hors chronométrage.
- **11 groupes** de l'étude réexécutés, dont **90 comparaisons** avant/après : réponses complètes, source en panne, mutation mémoire, filtres territoriaux, sessions/révocation, gardes et caches. Les reproductions des défauts de cache de L5 restent des constats, pas des correctifs de ce lot.
- **305 comparaisons supplémentaires** dans `edge-checks.cjs` : listes complètes et filtrées, erreurs, doublons, filtres combinés, quatre familles d'affiliations, IDs avec zéros, références manquantes et numéros en conflit. Les tableaux d'appels aux adaptateurs sont comparés exactement. Minuit à Kinshasa testé avant, après et à l'intérieur d'une réponse.
- **45 tests** de services, affiliations et licences, puis **14 tests** complémentaires de contrats/interface, profil, L1 et nouveaux tests du travail individuel ont réussi. Le nouvel adaptateur de test a été corrigé après un premier échec de typage dû à sa signature trop étroite ; typage final réussi.
- Syntaxe des scripts, vérification du patch et préservation des autres sources contrôlées. **Build final réussi** : compilation Next.js 16.2.0, typage intégré, génération de 50 pages statiques et finalisation, sortie 0.

Tests principaux : `node --import tsx --test tests/licences.test.ts tests/affiliations.test.ts tests/affiliation-active-unique.test.ts tests/affiliation-atomic-adapter.test.ts`, puis `node --import tsx --test tests/licences-individual-work.test.ts tests/resume-refresh.test.ts tests/licences-interface.test.ts tests/athlete-profile-presentation.test.ts`. Le script lint du dépôt est le typage ; aucun lint distinct n'est inventé.

## Mesures avant/après du 27 novembre

Nouvelles mesures sur les **services réels**, avec adaptateurs fermés en mémoire et sources exactes avant/après. Deux tailles : 128 et 1 024 athlètes, trois affiliations et licences par personne, 16 clubs. Génération, transpilation et comparaison préalable hors chronométrage ; deux échauffements, **neuf paires alternées** par scénario et taille, soit **144 échantillons** et huit scénarios appariés. Les sorties sont vérifiées avant les mesures et après chaque échantillon. Aucun prototype applicatif substitué.

| Scénario, 1 024 athlètes / 3 072 périodes | Durée écoulée médiane avant → après, ms | CPU processus médian avant, ms | Lectures avant / après | JSON complet identique, octets |
|---|---:|---:|---:|---:|
| Historique licences connu | 197,89 → 0,88 | 188 | 10 / 10 | 8 293 |
| Historique licences inconnu | 180,64 → 0,58 | 172 | 10 / 10 | 6 142 |
| Historique affiliations connu | 15,38 → 0,33 | 16 | 7 / 7 | 1 668 |
| Admissibilité individuelle | 409,26 → 0,68 | 423 | 10 / 10 | 1 016 |

Les médianes CPU après sont sous la résolution pratique de l'horloge Windows et apparaissent à zéro dans les échantillons : **elles ne signifient pas zéro calcul** et ne permettent pas de chiffrer un pourcentage d'économie CPU. CPU et durée écoulée sont des mesures distinctes ; le CPU peut dépasser le temps mural selon le processus et sa quantification. Aucune attente Google n'est simulée dans ces temps. Aucun appel externe réel, aucun volume réseau transféré mesuré. Le JSON ci-dessus est celui du service complet, pas la projection HTTP de l'historique.

Environnement relevé : Node 24.16.0, ICU 78.3, Windows 10.0.26200 x64, 12 processeurs logiques, mémoire totale 8 216 219 648 octets, libre 1 484 804 096 octets au début. Les programmes utilisateur restent hors contrôle ; `loadavg` Windows ne prouve pas une machine inactive. Une seule opération lourde de cette mission à la fois. L'horloge métier est volontairement figée au 26 novembre pour conserver les fixtures historiques ; la campagne est exécutée le 27. Ces résultats locaux ne sont ni une latence de production, ni une mesure CPU actif Vercel, ni une économie financière.

Les [échantillons bruts et distributions](mesures/benchmark.json), le [tableau avec Q1–Q3/min/max dans le JSON](mesures/benchmark-table.md), les [compteurs](mesures/work-final.json), les [cas limites](mesures/edge-checks.json) et les [groupes de contrôles](mesures/checks.json) restent consultables.

## Reproduction et limites

```powershell
node docs/performance/2026-11-27-l2-services/checks.cjs
node docs/performance/2026-11-27-l2-services/edge-checks.cjs
node docs/performance/2026-11-27-l2-services/work-test.cjs
node --max-old-space-size=768 docs/performance/2026-11-27-l2-services/benchmark.cjs
npm.cmd run typecheck
npm.cmd run build
node docs/performance/2026-11-27-l2-services/verify-lot.cjs
```

Exécuter successivement. Les scripts utilisent les fixtures et le chargeur fermé de l'étude précédente ; `services.cjs` charge les sauvegardes locales pour « before » et les sources applicatives présentes pour « after ». `prepare.cjs` ne doit jamais remplacer les sauvegardes existantes ; il sert uniquement à régénérer les harnais, sans modifier l'application.

Pas de nouvelle validation navigateur authentifiée : aucun composant UI n'a changé et les réponses sont comparées, mais le ressenti et le chemin Next complet restent à observer avec les mêmes comptes, volumes et environnement. Aucun accès Google réel, aucune mutation réelle ni observation CPU Vercel. La persistance du masquage prudent de L1 et les coûts réseau ne sont pas résolus par L2. Les contrôles de sécurité restent exécutés ; aucune décision métier nouvelle n'est bloquante.

## Diff et retour arrière

Sources de ce seul lot : `lib/licences.ts`, `lib/affiliations.ts` ; test ajouté : `tests/licences-individual-work.test.ts`. Rapport, sauvegardes et diagnostics dans ce dossier. Le [patch incrémental](lot.patch) est généré contre les copies locales avant L2, pas contre HEAD ; les modifications métier antérieures ne sont donc pas incluses.

`verify-lot.cjs` vérifie également que les trois sources de L1 correspondent toujours à son patch final et que les autres sources applicatives/configuration des trois dépôts restent celles de l'étude. `git apply --reverse --check docs/performance/2026-11-27-l2-services/lot.patch` vérifie la réversibilité sans appliquer de modification. Pour revenir en arrière, inverser ce seul patch après contrôle du contexte, jamais un reset des fichiers depuis HEAD. Aucun rollback de données.

Étape suivante : **L3**, agrégation de la synthèse des licences par club, afin de ne plus construire les DTO et résumés d'équipe inutilisés. L4 (volumes) et L5 (lectures/cache) restent séparés. **Non publié**.
