# L3 — synthèse des licences par club

**Développé et vérifié localement ; non publié.** Suite autorisée après L1 et L2. Aucun changement de données réelles, commit, push ou déploiement. Base : FEBACO `main`, `47f8f00e74e4401cc1e41a275d87dbdf76f46966`, avec les modifications locales préexistantes et les deux lots conservés. La branche, les SHA et les états Git complets des trois dépôts figurent dans [base.json](base.json). FEVOCO et COC restent en lecture seule ; les références documentaires sont celles de l'[étude revalidée](../2026-11-27-cpu-fluidite/README.md).

## Résultat et raccordement

`app/dashboard/licences/page.tsx` → GET `/api/licences?view=summary` → session, garde et périmètre existants dans `app/api/licences/route.ts` → `lib/licences.ts::athleteLicenceClubSummary` → mêmes dix lectures → agrégation → même contrat `{ clubs, seasons, summary, unresolved }`.

Seul le corps de `athleteLicenceClubSummary` change dans l'application :

- projection des champs nécessaires à l'agrégat, au lieu de construire les DTO individuels complets et un résumé par équipe inutilisé ;
- vérification du périmètre territorial sur les relations réelles avant ajout dans l'agrégat ;
- index `Set` des clubs autorisés pour compter les références introuvables, au lieu de `clubs.some` par licence ;
- réutilisation de deux `Intl.Collator` par réponse pour conserver le tri français des saisons numériques et des noms, sans reconstruire le comparateur numérique à chaque comparaison ;
- groupes club/saison calculés directement à partir des lignes minimales.

### Variantes et règles préservées

Le tri reste saison décroissante, date de délivrance décroissante, nom français croissant, avec stabilité des égalités. Ce tri choisit la première licence retenue par athlète/saison et l'ordre des groupes : le supprimer aurait changé le contrat en présence de doublons.

Le nombre `unresolved` porte toujours sur **toutes les licences autorisées avant déduplication**. Les groupes utilisent toujours les clés JSON `[athleteId, seasonId]` et `[clubId, seasonId]`, sans collision de séparateurs. Les zéros initiaux restent des chaînes. Les doublons de référentiels conservent le comportement existant des index (dernière ligne), tandis que la liste des clubs conserve son contrat brut filtré, y compris un club sans équipe.

Statut enregistré et validité effective restent distincts. Une affiliation inactive, introuvable ou appartenant à une autre personne ne devient pas valide. Sexe inconnu, saison absente et références manquantes gardent leurs replis actuels. Aucune règle de numéro à vie, de renouvellement ou de mutation n'est changée.

Les **dix lectures et leurs paramètres sont inchangés**, y compris les sources désormais inutilisées par la projection mais dont l'indisponibilité doit encore produire une erreur. Les index bruts restent construits par le lecteur existant. Aucune suppression de contrôle de sécurité, aucun cache personnel, aucun changement de timeout, TTL, invalidation ou dépendance. Les autres fonctions de `lib/licences.ts` sont vérifiées identiques octet pour octet à la base L2.

## Validation

- Test rouge avant modification : `tests/licence-club-summary-work.test.ts` échouait sur trois accès à des champs individuels inutilisés, attendu zéro ; les deux autres tests passaient. Test vert après modification.
- **38 tests ciblés réussis** : synthèse, contrats d'interface, licences, mutations simulées et non-régression du travail individuel L2.
- **202 comparaisons ciblées** de la réponse complète, de l'ordre des tableaux et des erreurs : 16 variantes × trois scopes × deux modes de filtrage du lecteur, 32 jeux mélangés déterministes × trois scopes et dix pannes de source. Les refus lors de la construction d'un périmètre invalide sont comparés avant/après, sans les convertir en liste vide.
- **11 groupes de contrôles** de l'étude réexécutés, dont 90 comparaisons complémentaires de non-régression sur les services individuels, gardes, scopes, sessions/révocation, caches et mutations mémoire. Les défauts connus du cache L5 restent des reproductions, pas des correctifs de L3.
- Typage réussi. Le lint du dépôt est un alias de ce contrôle ; aucun lint supplémentaire revendiqué.
- **Build final réussi**, sortie 0 : compilation Next.js 16.2.0, typage intégré, génération des 50 pages statiques et finalisation.
- Scripts syntaxiquement vérifiés, patch inverse vérifié avec `git apply --reverse --check`, autres sources/configurations préservées. [Preuves de préservation](mesures/preservation.json).

Commande des tests : `node --import tsx --test tests/licence-club-summary-work.test.ts tests/licences.test.ts tests/licences-individual-work.test.ts tests/licences-interface.test.ts`.

Les jeux couvrent notamment doublons à dates différentes, égalités stables, noms accentués, saisons numériques (`Été 2`, `Été 02`, `Été 10`), clés avec deux-points, zéros initiaux, changements de propriétaire d'une affiliation, absence de club/équipe/personne, sexe inconnu, ligue historique, périmètres fédéral/ligue/entente et source en panne. Les sorties et les appels aux adaptateurs sont comparés exactement.

## Mesures et résultats défavorables conservés

Le premier essai retirait les DTO sans réutiliser les comparateurs. Il a supprimé des lectures de champs mais n'a pas amélioré la durée de façon nette : **quatre des six scénarios avaient une médiane légèrement plus lente**. Exemple fédéral 1 024 : 227,02 → 232,30 ms. Les [108 échantillons initiaux](mesures/benchmark-initial.json), leur [tableau](mesures/benchmark-initial-table.md) et le code `licences.initial.txt` sont conservés ; ils ne sont ni effacés ni moyennés avec la campagne finale.

La mesure a donc conduit à réutiliser les comparateurs de tri, puis à refaire les comparaisons d'équivalence et la campagne. Résultats **finaux**, sur 1 024 athlètes et 3 072 périodes :

| Périmètre | Durée médiane locale avant → après, ms | CPU processus médian avant → après, ms | Lectures logiques avant / après | JSON identique, octets |
|---|---:|---:|---:|---:|
| Fédéral | 236,48 → 10,63 | 250 → 15 | 10 / 10 | 7 246 |
| Ligue | 87,17 → 5,52 | 93 → sous résolution | 10 / 10 | 3 702 |
| Entente | 40,23 → 2,85 | 47 → sous résolution | 10 / 10 | 1 930 |

Les compteurs hors chronométrage montrent sur la même fixture **9 216 accès aux champs individuels inutilisés → zéro**, et **3 088 lectures du nom d'équipe → zéro**, avec le même agrégat de 7 246 octets. Le tri utilise encore les noms d'athlètes pour conserver la priorité et l'ordre ; ils ne sont pas exposés par l'agrégat.

Deux volumes déterministes : 128 et 1 024 athlètes, trois affiliations et licences par personne, 16 clubs. Pour chaque volume : scopes fédéral, ligue et entente, avec le filtre territorial réel dans l'adaptateur. Génération des fixtures, transpilation et équivalence préalable hors chronométrage ; deux échauffements, neuf paires alternées, soit **108 échantillons par campagne**. Réponse vérifiée à chaque passage. Adaptateurs en mémoire fermés : **zéro appel Google réel**. Avant = copie exacte de L2 capturée avant ce lot ; après = code implémenté réel, aucun prototype substitué.

Les CPU à zéro dans les échantillons sont sous la résolution pratique de l'horloge Windows et ne signifient pas zéro calcul. CPU processus, durée écoulée et JSON sérialisé sont distincts ; aucun volume transféré réseau n'est mesuré. Le CPU actif Vercel, la latence Google et le gain financier ne sont pas mesurés et ne sont pas déduits de ces chiffres.

Environnement de la campagne finale : Node 24.16.0, ICU 78.3, Windows 10.0.26200 x64, 12 processeurs logiques, 8 216 219 648 octets de RAM et 1 672 179 712 octets libres au relevé. Autres programmes utilisateur hors contrôle ; `loadavg` Windows ne prouve pas une machine au repos. Une seule opération lourde de cette mission à la fois. Horloge métier figée au 26 novembre pour les fixtures historiques ; exécution des campagnes le 27.

Échantillons et distributions (médiane, Q1, Q3, minimum, maximum) : [benchmark.json](mesures/benchmark.json) et [tableau](mesures/benchmark-table.md). Compteurs : [work.json](mesures/work.json). Cas et erreurs : [comparisons.json](mesures/comparisons.json).

## Reproduction, limites et suite

Exécuter successivement :

```powershell
node docs/performance/2026-11-27-l3-synthese/compare.cjs
node docs/performance/2026-11-27-l3-synthese/checks.cjs
node docs/performance/2026-11-27-l3-synthese/work.cjs
node --max-old-space-size=768 docs/performance/2026-11-27-l3-synthese/benchmark.cjs
npm.cmd run typecheck
npm.cmd run build
node docs/performance/2026-11-27-l3-synthese/verify-lot.cjs
```

Les diagnostics réutilisent le chargeur et les fixtures fermés de l'étude. Les sauvegardes ne sont jamais remplacées par `prepare.cjs`. Le harnais `checks.cjs` conserve son ancien intitulé « services et prototypes », mais compare ici la source capturée avant L3 au code présent ; aucun prototype n'est intégré.

Pas de nouvelle observation authentifiée en navigateur : aucun composant UI ni contrat HTTP n'a changé, mais le parcours Next complet, les volumes réels et le ressenti restent à observer selon la recette de l'étude. Aucun compte, session ou mutation Google réels validés dans ce lot. Aucune preuve de performance en production. Aucun besoin de modification de classeur ni décision métier bloquante.

Diff applicatif : uniquement `lib/licences.ts::athleteLicenceClubSummary`. Nouveau test : `tests/licence-club-summary-work.test.ts`. [Patch exact du seul lot](lot.patch), distinct des évolutions locales antérieures. Le contrôle de préservation vérifie les trois fichiers de L1, la base finale L2, et l'identité de tout le reste de `lib/licences.ts` ; FEVOCO, COC, login, territoire, configuration et dépendances restent préservés.

Retour arrière : contrôler puis inverser uniquement ce patch, jamais restaurer le fichier depuis HEAD. `git apply --reverse --check docs/performance/2026-11-27-l3-synthese/lot.patch` vérifie sans modifier. Aucun rollback de données.

Prochain lot : **L4**, projection explicite des réponses de tableau. L5 (lectures concurrentes et cohérence des caches) reste distinct. **Non publié**.
