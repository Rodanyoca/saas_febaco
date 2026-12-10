# Acteurs : lectures au retour de fenêtre et d’onglet — 10 décembre 2026

Base de comparaison : `420a2cf8fe0329f4c1174fea5b230b14b4efde1f`.
Changements locaux, sans publication. Aucun accès Google réel dans les recettes.
`next-env.d.ts` et `debug.log` étaient déjà modifiés/non suivis avant ce travail.

## Reproduction et cause

`node scripts/verify-actor-read-lifecycle.cjs .tmp/actor-read-after.json`
exécute les composants React réels dans Chromium, avec navigation Next simulée
et interception HTTP de toutes les API. Les données et mutations sont fictives.
Playwright provient de l’installation existante de `../fevoco-managment`.

La même recette a échoué avant correction :

| Parcours | Avant | Après |
|---|---:|---:|
| Liste Athlètes : trois retours de focus/visibilité | 3 lectures supplémentaires | 0 |
| Fiche Athlète : trois retours de focus/visibilité | 3 lectures d’affiliations supplémentaires | 0 |
| Fiche Coach : deux revisites des onglets | 8 appels supplémentaires | 0 |
| Fiche Médecin : deux revisites des onglets | 8 appels supplémentaires | 0 |
| Fiche Officiel : deux revisites des onglets | 8 appels supplémentaires | 0 |
| Fiche Arbitre : deux revisites des onglets | 2 appels supplémentaires | 0 |

Les abonnements `focus`/`visibilitychange` relançaient les lectures à chaque
retour, même après dédoublonnage des deux signaux. Les contenus Radix des onglets
étaient démontés puis remontés, réexécutant leurs effets de chargement.
L’historique des licences d’entourage appelait la liste générale, enrichissait
toutes les licences et produisait les options de tous les acteurs avant le
filtrage individuel dans le navigateur.

## Correction

- Suppression des déclencheurs de lecture au seul retour de focus/visibilité
  sur la liste Athlètes et le panneau Affiliations.
- Onglets des fiches Coach, Médecin, Officiel et Arbitre : montage à la première
  visite, puis conservation jusqu’à la sortie de la fiche. Les contenus inactifs
  sont masqués avec `hidden`. La clé de l’acteur réinitialise leur état.
- Actualisation manuelle des athlètes et des historiques de licences
  d’entourage. Les actions explicites, erreurs et changements de saison
  continuent à déclencher une lecture.
- Options du formulaire de licence Athlète chargées à son ouverture.
  Référentiels d’affiliation Coach/Médecin différés à l’ouverture du formulaire.
  Les référentiels Officiel restent chargés pour préserver les libellés affichés.
- `/api/actor-licences?type=…&actorId=…` utilise une lecture individuelle exacte :
  filtre avant enrichissement, cinq sources logiques au lieu de huit, aucune
  synthèse globale ni liste d’options dans la réponse. Le nombre de requêtes
  HTTP Google dépend toujours du cache et du regroupement existants.
- Les maps de libellés de licences sont construites une fois par résultat.

Ce premier lot n’ajoutait pas de cache métier global dans le navigateur. Quitter une
fiche puis y revenir la recharge. Une modification externe n’est plus détectée
par un simple focus : utiliser Actualiser ou rouvrir la fiche. Les données
conservées restent propres à la fiche montée. Les gardes serveur, le contexte
territorial, les contrôles d’écriture et les TTL Google sont inchangés.

## Mesure CPU isolée

La livraison regroupée ajoute ensuite un cache en mémoire des listes d’acteurs
de 60 secondes, invalidé après édition, changement de saison ou déconnexion.
Elle ajoute les onglets de la fiche Athlète ; ses affiliations restent chargées
pour alimenter le résumé. La recette finale est conservée dans
`../2026-12-10-global-cpu/pre-push-browser.json` : les six écrans passent sans
lecture supplémentaire au retour de fenêtre ou à la revisite des onglets.

Fixture de quatre familles d’acteurs, quatre licences de l’identité demandée,
lectures en mémoire. Avant : service général de la base ci-dessus, avec recherche
puis filtre exact du client. Après : service individuel. Égalité des historiques
vérifiée avant chronométrage, zéros initiaux préservés.

Trois échauffements, sept paires alternées avant/après, vingt appels par batch.
CPU de processus via `process.cpuUsage`, médianes en millisecondes par appel :

| Licences dans la fixture | CPU avant | CPU après | Durée avant | Durée après |
|---|---:|---:|---:|---:|
| 4 096 | 51,55 | sous la résolution de cette mesure | 52,02 | 0,29 |
| 16 384 | 479,65 | 0,80 | 497,80 | 1,01 |

Un CPU nul sur la petite fixture est un effet de quantification Windows,
pas une consommation nulle. Ces mesures excluent authentification, réseau,
lecture/décodage des classeurs et navigateur. Ce ne sont ni des mesures de
production ni une estimation du gain CPU global de l’application.

Les échantillons sont dans `cpu.json`. Le harnais est conservé sous
`benchmark.ts.txt` : pour le rejouer, le copier dans `.tmp/benchmark-actor-history.ts`,
extraire `lib/actor-licences.ts` du commit de base en UTF-8 dans
`.tmp/actor-history-before.ts`, puis lancer
`node_modules/.bin/tsx.cmd .tmp/benchmark-actor-history.ts`.

## Validation

- Recette Chromium : six écrans, retours de fenêtre, revisites d’onglets,
  panneau actif unique, actualisation manuelle, erreur puis reprise,
  changement de saison, options de formulaire différées. Une affiliation
  fictive enregistrée provoque une confirmation d’affiliation et une seule
  relecture de validité des licences ; une licence fictive enregistrée ne
  recharge que son historique.
- Tests individuels : quatre familles, égalité avec les DTO généraux,
  cinq sources, aucune présentation d’une autre identité, type/ID invalides
  refusés avant lecture.
- `npm.cmd run typecheck` : réussi au moment de cette passe.
- Suite complète : **405/410**, mêmes cinq échecs que le relevé initial
  **403/408** : deux assertions de fiche Athlète, une de fiche Club,
  navigation Licences et inclusion du module national au dashboard.
- Revue React : effets nettoyés, dépendances explicites, pas de réponse
  personnelle partagée entre fiches, montage différé et masquage des onglets.

Limites : les navigateurs utilisent des réponses synthétiques ; authentification,
filtrage territorial et écritures Google réelles ne sont pas exercés par cette
recette. Le bloc Clubs et les autres modules restent hors de ce lot.
