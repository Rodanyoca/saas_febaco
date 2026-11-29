# Check CPU FEBACO — 29 novembre 2026

Base : branche `livraison/febaco-harmonisation-l1-l5-20261127`, SHA `8fce1a307f67b909e14296961a2128299b8f05eb`. État initial : seul `debug.log` non suivi, conservé. **Deux correctifs développés et vérifiés localement, non publiés.** Aucun compte, classeur, dépendance, cache, timeout ou droit modifié ; aucun commit/push/déploiement dans ce lot.

## Résultat et portée

Le check confirme les optimisations déjà acquises : `lib/athlete-sort.ts` réutilise son Collator ; la liste appelle `/api/athletes?view=table` ; L2 filtre les parcours individuels avant enrichissement ; L3 évite les DTO personnels dans la synthèse ; L5 regroupe les lectures compatibles en conservant les barrières `fresh`, de génération et d'invalidation. Ces travaux ne sont pas réannoncés comme nouveaux.

Deux travaux inutiles restants ont été reproduits puis corrigés :

1. **Dashboard / KPI Licences** — `lib/dashboard/affiliation-summary.ts::summarizeDashboardLicences` filtrait plusieurs fois les mêmes populations, reconstruisait un tableau global et résolvait plusieurs fois le même statut pour les totaux et les familles. Un seul passage par population calcule désormais les compteurs communs et par famille. Les types inconnus restent dans le global, hors familles connues. L'ordre des familles, la dernière référence de statut, les statuts inconnus, les dates et les bornes restent inchangés.
2. **Synthèse Licences par club** — `lib/licences.ts::athleteLicenceClubSummary` calculait la validité calendaire de l'affiliation avant de vérifier le statut de licence et la concordance de son propriétaire. L'ordre des prédicats purs est inversé : une licence non active, ou liée à une autre personne, ne peut déjà pas être valide. Les dates sont calculées seulement si elles peuvent changer le résultat. Le filtre territorial reste exécuté avant ces traitements.

Tests de travail rouges avant correction : 12 lectures du statut pour deux lignes de dashboard, attendu 2 ; trois calculs de date pour trois licences d'une même affiliation dont une seule active, attendu 1. Tests verts après correction. Il ne s'agit pas de supprimer une validation de mutation : seul un calcul booléen en lecture évitable est court-circuité. `activeAffiliation` conserve ses règles et sa gestion des dates invalides.

## Mesures finales sur les services réellement implémentés

CPU **du processus local**, en millisecondes par appel, médiane [Q1–Q3]. Les données et modules sont préparés hors chronométrage, deux échauffements, neuf paires avant/après en ordre alterné. Les batches de 100/200 appels dashboard et quatre appels synthèse réduisent l'effet de la quantification CPU Windows ; les échantillons bruts de batch sont conservés. Aucune requête Google.

| Calcul / fixture | CPU avant | CPU après | Durée écoulée médiane avant → après | JSON avant = après |
|---|---:|---:|---:|---:|
| Dashboard, 4 096 enregistrements | 0,550 [0,545–0,625] | 0,155 [0,155–0,160] | 0,579 → 0,160 ms | 357 octets |
| Dashboard, 32 768 enregistrements | 4,840 [4,830–5,000] | 1,250 [1,250–1,250] | 4,913 → 1,250 ms | 373 octets |
| Synthèse, 24 576 licences, affiliations successives distinctes | 101,50 [97,75–101,50] | 82,00 [78,25–82,00] | 101,314 → 80,288 ms | 7 672 octets |
| Synthèse, 24 576 licences, même affiliation active pour les renouvellements | 90,00 [90,00–93,75] | 82,00 [82,00–82,00] | 92,248 → 81,718 ms | 7 672 octets |

Les pourcentages ne décrivent que ces calculs isolés : le gain absolu du dashboard reste de quelques millisecondes même sur la grande fixture. La synthèse reste plus coûteuse que cet agrégateur. Elle conserve notamment ses index et son tri nécessaires à la priorité des doublons et à l'ordre des groupes. Les volumes synthétiques ne sont pas une mesure de la base réelle.

La première mesure non batchée du dashboard donnait des CPU nuls ou quantifiés : elle a motivé le protocole par batch, sans en tirer de conclusion de consommation nulle. Un passage synthèse a partiellement chevauché un contrôle TypeScript : ses résultats sont conservés dans `summary-overlap-excluded.json`, explicitement exclus, puis la mesure finale a été réexécutée seule. Les autres applications de l'utilisateur restent incontrôlées ; ce n'est pas un laboratoire isolé.

## Appels, volume, sécurité et affichage

| Parcours | État après ce lot |
|---|---|
| Dashboard UI → API agrégée → chargement borné → compteurs | Même contrat et mêmes sources ; seul calcul des compteurs licences changé |
| Licences UI → `/api/licences?view=summary` → garde/session/périmètre → dix lectures → agrégats | **Dix lectures logiques inchangées**, mêmes plages et erreurs ; aucun appel par titulaire ou carte |
| Athlètes liste → API explicite `view=table` | Projection existante préservée ; aucun nouveau changement |
| Fiche Athlète / historique licences | Chargement à la demande et filtres individuels existants préservés |
| Caches / sécurité | Aucun TTL, repli, invalidation, droit, lecture fraîche de sécurité ou session modifié |
| Présentation Licences et pagination récemment harmonisées | Aucun fichier d'interface modifié |

Le numéro à vie, la séparation identité/affiliation/licence, les renouvellements, les comptages de KPI et la distinction statut enregistré/validité restent identiques. Les refus et pannes ne deviennent pas des zéros. Aucune donnée personnelle n'est ajoutée aux réponses.

Une **lecture logique** est un appel à l'adaptateur ; un **appel externe** est une requête réellement envoyée. Ici les adaptateurs sont en mémoire, donc zéro appel externe observé ; cela ne signifie pas dix appels Google réels par parcours. Le **volume JSON** est la taille sérialisée non compressée ; le volume transféré réseau n'est pas mesuré. La **durée écoulée** inclut les attentes ; le CPU processus est relevé séparément. Le **CPU actif Vercel** comptabilisé par la plateforme n'est pas mesuré. Aucun gain de facture ni contribution globale ne peut être déduit de ces fixtures.

## Preuves et reproductibilité

- `check.cjs` : service dashboard réel, avant capturé dans `dashboard-before.ts.txt`, prototype exploratoire isolé, puis service final. 240 comparaisons : 40 jeux, trois variantes de références, deux dates. Vide, bornes, inconnu, types manquants et doublons de référentiel inclus.
- `summary.cjs` : service Licences réel via l'adaptateur injectable, avant `licences-before.ts.txt`, puis code final. 56 comparaisons de réponses : scopes fédéral/ligue/entente/hors périmètre, doublons, orphelins, dates invalides, mauvais propriétaire, sexe/saison/statut inconnu, absence d'équipe, dix pannes de source. JSON complet et ordre comparés. Les échantillons temporels vérifient aussi les dix lectures.
- `implemented-results.json`, `summary-implemented-results.json` : conclusions et échantillons finaux. Les fichiers `prototype*-results.json` et `summary-prototype-results.json` sont exploratoires, pas une preuve de correctif livré.
- 47 tests ciblés réussis : `dashboard-licence-work`, `dashboard-affiliations`, `dashboard-summary`, `dashboard-data`, `licence-club-summary-work`, `licence-kpi`, `licences`. Mutations exclusivement simulées.
- `npm run typecheck` réussi ; lint du dépôt = alias du typage, pas de moteur de lint séparé exécuté. `git diff --check` et `node --check` des deux scripts réussis.
- Build final `corepack pnpm@10.28.0 run build` réussi, sortie 0 : `build-result.json`. Contrôle de préservation réussi : `preservation.json`, snapshots avant identiques à HEAD, seuls les deux fichiers applicatifs annoncés changent ; interfaces, dépendances, garde, session, cache Sheets et projection Athlètes inchangés. 296 comparaisons et 72 échantillons finaux contrôlés. Aucun AGENTS applicable trouvé après vérification des ancêtres et sous-dossiers concernés.
- Pas de nouvelle recette navigateur : aucun changement d'interface, contrats complets comparés sur fixtures. Pas de session authentifiée réelle validée. Aucun push ni déploiement ; ces résultats ne prouvent pas une consommation CPU de production.

Commandes, à exécuter successivement, sans build ni navigateur simultané :

```
node docs/performance/2026-11-29-check-cpu/check.cjs --implemented --assert-work
node docs/performance/2026-11-29-check-cpu/summary.cjs --implemented
```

Documents relus : rapports L3 synthèse et L5 lectures, backlog et scripts de l'étude `2026-11-27-cpu-fluidite`, documentation métier `docs/modules/acteurs-affiliations-licences.md` et rapport KPI `docs/reprise-febaco-2026-11-24/licences-kpi-2026-11-28.md`. Le présent check porte sur le code local après leur livraison ; leurs mentions historiques « non publié » ne prouvent pas l'état actuel de production. Les chemins, branche et SHA sont ceux vérifiés en début de mission ; aucun AGENTS applicable n'avait été trouvé lors des lots précédents.

## Suite recommandée et limites

1. **Observer la production avant un nouveau chantier global** : version effectivement servie, fréquences et statuts par route normalisée, fenêtre/rétention explicites. Cette mission n'a pas consulté la télémétrie ni relancé de requête Observability Plus. Sans fréquence réelle, impossible d'identifier la contribution dominante ou une consommation totale.
2. **Profiler les transformations et index des fiches individuelles** si elles sont fréquentes : L2 évite déjà l'enrichissement hors acteur, mais les lectures et index de références restent à quantifier. Préserver le détail complet et les erreurs de source ; ne pas recopier un cache FEVOCO sans contrat de fraîcheur.
3. **Étudier le tri de la synthèse uniquement avec preuve de priorité équivalente** : les comparaisons de noms et les index restent une piste, pas un correctif livré. Ne pas supprimer le tri au motif qu'il s'agit de KPI : il choisit les doublons et l'ordre des groupes.
4. Les attentes réseau et la succession des états UI ne sont pas requalifiées en CPU. L1 est conservé ; aucun timeout raccourci, aucun écran d'indisponibilité ajouté, aucun cache global de droits.

Retour arrière : inverser uniquement les modifications de `lib/dashboard/affiliation-summary.ts` et du prédicat `valid` dans `athleteLicenceClubSummary`, sans remplacer les fichiers entiers et sans réinitialiser les travaux locaux. Les snapshots et tests documentent les deux comportements. Aucun retour arrière de données requis.
