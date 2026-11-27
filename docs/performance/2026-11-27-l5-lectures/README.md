# L5 — lectures concurrentes, invalidation et fraîcheur

**Développé et vérifié localement ; non publié.** Base FEBACO `main`, `47f8f00e74e4401cc1e41a275d87dbdf76f46966`, avec les évolutions locales et L1–L4 conservés. Références FEVOCO/COC en lecture seule : [étude et versions](../2026-11-27-cpu-fluidite/README.md). Leurs mécanismes de cache ne sont pas copiés. Aucun changement de dépendances, configuration, classeur ou donnée réelle ; aucun commit, push ou déploiement.

## Contrat retenu

| Sujet | Garantie locale |
|---|---|
| Clé compatible | Même classeur, onglet, plage canonique, bloc et génération ; les largeurs non équivalentes ne sont pas confondues |
| Lecture ordinaire | Cache brut valide selon les TTL existants ; sinon peut rejoindre une lecture fraîche compatible ou une lecture ordinaire compatible |
| `fresh:true` | Ignore le cache ; ne rejoint jamais une lecture ordinaire ; peut partager une lecture fraîche déjà en cours de même génération |
| Quota | Repli périmé ordinaire conservé uniquement si sa génération est encore valide, sans prolonger son TTL ; **aucun repli périmé pour `fresh`** |
| Invalidation connue | Génération incrémentée par classeur/onglet, toutes plages supprimées comme auparavant ; une réponse de génération antérieure ne repeuple pas le cache |
| Deux lectures concurrentes de même plage | Seule la dernière lecture démarrée peut publier dans le cache ; une ancienne lecture ordinaire ne remplace pas une réponse fraîche plus récente |
| Appel déjà engagé | Peut encore recevoir sa réponse ancienne ; le lot ne prétend ni annuler le SDK ni transformer une lecture déjà engagée en transaction fraîche. Un appel lancé après invalidation ne rejoint pas cette ancienne génération |
| Portée | Instance Node uniquement ; aucune garantie distribuée entre instances ni notification automatique d'écriture externe |

« Fresh » signifie donc contourner le cache et les pending ordinaires dans la génération connue ; ce n'est pas une transaction multi-onglets ni une connaissance instantanée des écritures externes non invalidées. Deux fresh compatibles peuvent partager le même instant de lecture. Une lecture ordinaire peut encore utiliser son cache valide pendant qu'une lecture fraîche est en cours, conformément à sa politique ordinaire.

## Implémentation et dépendances

Un seul fichier applicatif modifié : **`lib/google-sheets.ts`**.

- `readSheetRowsBatch` réutilise désormais la même file et les mêmes promesses brutes par plage que `readSheet`. Le regroupement par microtâche existait déjà ; aucun délai artificiel n'est ajouté.
- Les files distinguent lecture fraîche et ordinaire. Les pending distinguent aussi la génération et le bloc. Les classeurs et les plages incompatibles restent séparés ; un même batch SDK peut transporter plusieurs plages différentes sans les assimiler.
- Les générations empêchent la réinsertion après invalidation. Un jeton par requête protège aussi contre une ancienne réponse terminant après une réponse plus récente sans invalidation explicite.
- Le nettoyage des pending est conditionné à l'identité de la requête ; il ne supprime pas le successeur d'une lecture précédente.
- Le batch retourne les valeurs reçues par chaque promesse, puis les convertit et les filtre **dans le contexte async de chaque appelant**. Il ne relit plus tard une valeur globale qui a pu être remplacée ou évincée.
- Le stockage du batch utilise le helper existant et sa capacité de 100 entrées, auparavant contournée par ce chemin. Les résultats d'un batch dépassant cette capacité restent complets car ils ne dépendent plus de leur présence finale dans le cache.

Les conversions d'en-têtes et les validations de configuration sont conservées, y compris pour un batch vide. Les noms de feuilles avec des variantes de casse gardent leurs clés de retour. Les erreurs conservent leurs codes et statuts ; le contexte d'erreur d'un batch indique maintenant la feuille concernée par le consommateur, au lieu de la seule liste agrégée des feuilles manquantes.

Les métriques internes changent de couverture : `pending` et les hits/misses incluent désormais les plages demandées par le batch, et `staleFallbacks` compte les replis de ces plages. Ce ne sont pas des compteurs d'appels SDK ; comparer leurs anciennes valeurs directement aux nouvelles serait trompeur.

**Pas de modification des mutations.** Tous les corps de fonction depuis `writeSheetRowByHeaders` jusqu'à la fin du fichier sont vérifiés identiques à la base du lot. Les mêmes invalidations restent appelées aux mêmes endroits ; leur barrière de génération est le changement intentionnel. Aucune cascade de données, changement de schéma ou réduction du périmètre d'invalidation.

TTLs par défaut inchangés : opérationnel 120 s, référentiel 900 s, toujours configurables comme avant. Le cache brut préexistant reste local au processus ; aucun nouveau cache de dossiers ou de résultats filtrés par droits. Le repli quota ordinaire conserve sa limite historique (âge non borné par ce code) : ce lot ne l'étend pas et l'interdit pour fresh et après invalidation. Annuaire de sécurité de 10 s, révocation, sessions, permissions, garde serveur, concurrence Google, retries et timeouts sont inchangés.

## Tests et preuves

Le harnais `tests/helpers/sheets-cache.cjs` exécute les vrais modules TypeScript, avec SDK fermé et cellules synthétiques. Il conserve le vrai `AsyncLocalStorage` et le vrai filtre territorial. Aucune variable réelle d'environnement n'est lue par ce harnais ; tous les classeurs y ont des identifiants synthétiques. Son cache de code compilé ne contient que du code de test, pas des données métier, et chaque scénario instancie ses propres caches applicatifs.

Avant correction : la boucle de neuf tests avait **six échecs et trois succès**. Elle reproduisait deux appels single/batch, la lecture fraîche recevant la version ancienne et le repli quota après invalidation. Un premier essai de harnais a été interrompu parce que son attente retenait la promesse que le code incorrect partageait ; les portes ont ensuite été libérées avant les assertions pour obtenir une boucle rouge bornée.

Après correction : **34 tests ciblés réussis**, comprenant quinze scénarios du nouveau fichier `tests/google-sheets-cache.test.ts`, les tests quota existants, l'adaptateur atomique et la passerelle de requêtes Google. [Journal](tests.log) et [code de sortie](mesures/test-result.json).

Cas vérifiés :

- single + batch compatibles, deux fresh et consommateur ordinaire ; fresh/ordinaire incompatibles restent deux demandes ;
- cache froid, chaud, expiration des deux TTL, batch partiellement chaud, doublons, casse et largeurs différentes ;
- quota ordinaire avec repli sans renouvellement du TTL, quota fresh refusé, autre panne conservée ;
- invalidation avant envoi, pendant lecture, deux invalidations successives, retour tardif et nettoyage sans perte du pending suivant ;
- deux utilisateurs sur les mêmes cellules : une ligue ne reçoit que A et une entente ne reçoit que B, avec un seul SDK simulé ; le lecteur fédéral reçoit ensuite les deux depuis le même cache brut ;
- appel réel du helper d'écriture avec SDK d'écriture **simulé** : invalidation après confirmation puis lecture fraîche indépendante de l'ancienne lecture ;
- batch de 105 feuilles : toutes les réponses sont présentes malgré la capacité du cache ; absence de pending résiduel ;
- passerelle : retries, quota Drive, `Retry-After`, concurrence, timeout et écritures non idempotentes conservés.

L'ancien test quota qui reconnaissait une ligne de code par expression régulière a été remplacé par une vérification réelle de deux lectures fraîches concurrentes ; ses autres tests sont conservés.

**Dix groupes de contrôle** complémentaires sont réexécutés dans `checks.cjs` : API Athlètes complète et individuelle, panne, mutation mémoire, cache corrigé, annuaire sans repli périmé, refus de droits, dashboard, club sans relations, scopes et session révoquée/inactive. Le groupe historique comparant des prototypes individuels est retiré de ce harnais L5 : il ne vérifierait pas le cache corrigé. Les documents historiques restent intacts ; seules les attentes de la nouvelle copie sont mises à jour. [Résultats](mesures/checks.json).

**Typage et build final réussis.** Compilation Next.js 16.2.0, typage intégré et génération des 50 pages statiques, sortie 0 ; [journal de build](build.log) et [résultat persistant](mesures/build-result.json). Le build utilise l'accès réseau autorisé pour les polices Google existantes, sans modifier ces ressources ni la configuration. Aucune navigation authentifiée ou mutation Google réelle n'est revendiquée.

## Mesures locales

Deux tailles : 100 et 1 000 lignes synthétiques, avec les mêmes en-têtes et valeurs avant/après. Module réel avant L5 capturé dans `google-sheets.before.txt`, puis module implémenté. Génération des cellules, chargement/transpilation et préchauffage hors chronométrage. Deux échauffements et neuf paires alternées pour quatre scénarios par taille : **144 échantillons**, huit comparaisons appariées, sorties strictement équivalentes avant et à chaque passage.

| Scénario | Lectures appelantes | SDK simulés avant → après | Plages envoyées avant → après |
|---|---:|---:|---:|
| Single + batch froids, même plage | 2 | 2 → 1 | 2 → 1 |
| Single + batch chauds | 2 | 0 → 0 | 0 → 0 |
| Single + batch fresh compatibles | 2 | 2 → 1 | 2 → 1 |
| Deux largeurs non équivalentes | 2 | 2 → 1 batch | 2 → 2 |

Un regroupement n'est pas une suppression de plage : les deux largeurs du dernier cas restent demandées. Le cas fresh + ordinaire conserve intentionnellement deux SDK et n'est pas présenté comme optimisé. **Tous les appels externes réels sont nuls** dans ces diagnostics ; la fréquence de ces chevauchements en production n'est pas connue.

Les temps CPU processus et durées écoulées sont conservés séparément, avec médiane, Q1/Q3, minimum/maximum. Les médianes CPU sont ici sous la résolution pratique Windows et apparaissent à zéro : aucun gain CPU chiffré ni économie Vercel ne peut en être tiré. Les cas défavorables restent conservés : par exemple, sur 100 lignes à froid, 0,739 → 0,844 ms ; fresh 0,462 → 0,472 ms. Sur 1 000 lignes à froid : 4,697 → 2,691 ms. Ce ne sont ni des latences Google ni des mesures de navigation. Le volume JSON est celui des résultats synthétiques sérialisés, pas un volume réseau transféré.

[Échantillons et environnement](mesures/benchmark.json), [tableau](mesures/benchmark-table.md). Node 24.16.0, ICU 78.3, Windows 10.0.26200 x64, 12 processeurs logiques, RAM totale 8 216 219 648 octets et libre 797 949 952 octets au relevé. Autres programmes utilisateur hors contrôle ; `loadavg` Windows ne prouve pas une machine inactive. Aucun build ou navigateur de cette mission pendant le benchmark. Horloge contrôlée pour les expirations dans les tests, et fixe à zéro pendant les temps.

## Recette et limites

Commandes à exécuter successivement :

```powershell
node --import tsx --test tests/google-sheets-cache.test.ts tests/sheets-quota.test.ts tests/affiliation-atomic-adapter.test.ts tests/google-request-gateway.test.ts
node docs/performance/2026-11-27-l5-lectures/checks.cjs
node --max-old-space-size=768 docs/performance/2026-11-27-l5-lectures/benchmark.cjs
npm.cmd run typecheck
npm.cmd run build
node docs/performance/2026-11-27-l5-lectures/verify-lot.cjs --final
```

Pas de nouveau parcours navigateur simulé pour un changement sans UI : les tests utilisent directement les sources, la passerelle et le contexte territorial. Il reste à observer une consultation Next authentifiée normale (liste, détail, licences, saison et retour de focus), en relevant version servie et initiateurs des requêtes, sans parcours automatisé répétitif en production. Les écritures restent à tester uniquement dans l'environnement isolé déjà fourni. Le gain réel d'appels Google demande une observation autorisée, pas une extrapolation de ces fixtures.

Une autre instance ou une modification externe peut conserver son ancien cache jusqu'à son TTL : aucune invalidation distribuée n'est ajoutée. Un appel déjà commencé peut recevoir son ancien résultat, sans réinsertion dans le cache ; une annulation client ne prouve pas l'arrêt du SDK. Ces limites ne sont pas masquées par un timeout raccourci ou un état « indisponible » prématuré. Aucun achat, métrique Observability Plus, changement d'offre ou déploiement.

## Diff et retour arrière

Application : `lib/google-sheets.ts` uniquement. Tests : `tests/google-sheets-cache.test.ts`, `tests/helpers/sheets-cache.cjs`, et adaptation ciblée de `tests/sheets-quota.test.ts`. Diagnostics et sauvegardes dans ce dossier. [Patch incrémental exact](lot.patch), construit contre les copies locales avant L5, sans inclure L1–L4.

Le contrôle de préservation vérifie les sources finales des quatre lots, les corps des mutations et les autres sources/configurations des trois dépôts. [État Git et préservation](mesures/preservation.json). Login, territoire, acteurs, affiliations, licences et leurs règles sont conservés. Aucun classeur à modifier, aucune décision métier nouvelle bloquante.

Retour arrière technique : vérifier le patch avec `git apply --reverse --check docs/performance/2026-11-27-l5-lectures/lot.patch`, puis contrôler son inversion ciblée dans l'environnement local ; jamais de reset depuis HEAD. Une inversion réintroduirait les courses et la faiblesse fresh documentées : la recette de fraîcheur redeviendrait rouge. Aucun rollback de données. **Non publié**.
