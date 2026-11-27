# Documentation de référence FEBACO

Cette documentation décrit le comportement observé dans le dépôt
`febaco-managment` au 4 novembre 2026. Elle couvre le code présent dans le
dépôt, pas nécessairement la version déployée ni l’état actuel des classeurs
Google.

Depuis l’accueil du projet, commencer par le
[README](../README.md). Le présent index sert de parcours détaillé et de
référence pour interpréter les constats.

## Lire les documents dans le bon ordre

1. [Architecture et données](./architecture-et-donnees.md) — organisation de
   l’application, sources de données et règles transversales.
2. [Sécurité et accès](./securite-et-acces.md) — authentification,
   autorisations et périmètres.
3. Guides fonctionnels :
   - [Structure territoriale](./modules/structure-territoriale.md)
   - [Acteurs, affiliations et licences](./modules/acteurs-affiliations-licences.md)
   - [Compétitions](./modules/competitions.md)
   - [Équipes nationales](./modules/equipes-nationales.md)
   - [Activités et documents](./modules/activites-et-documents.md)
4. [Exploitation et qualité](./exploitation-et-qualite.md) — configuration,
   commandes, vérifications et limites de l’audit.
5. [Écarts et décisions à confirmer](./ecarts-et-decisions.md) — divergences
   entre les textes historiques et le code, ainsi que points métier ouverts.
6. [Archives](./archive/README.md) — documents antérieurs conservés sans
   prétendre qu’ils décrivent tous l’état actuel.

## Autorité et vocabulaire de statut

- **Implémenté** signifie que le comportement est présent dans le code inspecté.
  Cela ne prouve ni son déploiement ni sa validation métier.
- **Testé** signifie que des tests du dépôt couvrent explicitement le
  comportement. La présence d’un test n’est pas une preuve de conformité aux
  classeurs de production.
- **À confirmer** signifie qu’une règle est ambiguë, contradictoire ou exige une
  décision métier.
- **Non vérifié** signifie que cette passe n’a pas contrôlé l’environnement,
  les données Google réelles ou le déploiement.

Lorsqu’un ancien document contredit cette référence, ne pas appliquer
automatiquement l’un ou l’autre comme décision métier : consulter
[les écarts](./ecarts-et-decisions.md), vérifier le code et obtenir la
confirmation appropriée.

## Termes employés

- **Acteur** : personne gérée dans l’une des familles du module Acteurs.
- **Affiliation** : relation datée entre un acteur et une équipe ou entité.
- **Engagement** : participation d’une équipe à une compétition.
- **Périmètre territorial** : données accessibles selon les rattachements d’un
  compte. Il ne garantit pas que toutes les feuilles soient filtrées de façon
  identique.
- **Route API** : point d’entrée HTTP sous `app/api/`; une opération affichée
  dans l’interface n’implique pas que toutes les opérations de gestion soient
  exposées.

## Sources examinées

Les guides citent les principaux modules dans `lib/`, les routes dans
`app/api/`, les pages dans `app/dashboard/`, les tests dans `tests/` et les
scripts du dépôt. Les règles observées sont principalement dans
[`lib/territorial.ts`](../lib/territorial.ts),
[`lib/actors.ts`](../lib/actors.ts),
[`lib/affiliations.ts`](../lib/affiliations.ts),
[`lib/licences.ts`](../lib/licences.ts),
[`lib/actor-licences.ts`](../lib/actor-licences.ts),
[`lib/competitions.ts`](../lib/competitions.ts),
[`lib/competition-play.ts`](../lib/competition-play.ts),
[`lib/national-teams.ts`](../lib/national-teams.ts),
[`lib/activities.ts`](../lib/activities.ts) et
[`lib/documents.ts`](../lib/documents.ts).

La documentation antérieure a été déplacée dans `docs/archive/` afin de la
préserver. Son contenu et ses dates sont historiques; les archives ne sont pas
la source de référence de l’état courant.
