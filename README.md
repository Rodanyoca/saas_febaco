# FEBACO Management

Application de gestion des structures territoriales, acteurs, affiliations,
licences, compétitions, équipes nationales, activités et documents de la
FEBACO.

## Documentation

La [documentation de référence](./docs/README.md) décrit le code présent dans
le dépôt et indique les règles qui restent à confirmer. Pour démarrer :

| Domaine | Guide |
|---|---|
| Architecture, données et intégrations | [Architecture et données](./docs/architecture-et-donnees.md) |
| Comptes, droits et périmètres | [Sécurité et accès](./docs/securite-et-acces.md) |
| Ligues, ententes, clubs et équipes | [Structure territoriale](./docs/modules/structure-territoriale.md) |
| Acteurs, affiliations et licences | [Acteurs, affiliations et licences](./docs/modules/acteurs-affiliations-licences.md) |
| Compétitions et résultats | [Compétitions](./docs/modules/competitions.md) |
| Équipes nationales | [Équipes nationales](./docs/modules/equipes-nationales.md) |
| Activités et documents | [Activités et documents](./docs/modules/activites-et-documents.md) |
| Commandes, configuration et vérifications | [Exploitation et qualité](./docs/exploitation-et-qualite.md) |
| Divergences et décisions métier ouvertes | [Écarts et décisions à confirmer](./docs/ecarts-et-decisions.md) |

Les documents antérieurs sont conservés dans
[`docs/archive/`](./docs/archive/README.md). Ils sont historiques et ne
constituent pas tous une description à jour de l’application.

## Développement local

Depuis la racine du dépôt, installer les dépendances verrouillées puis démarrer
le serveur :

```powershell
npm ci
npm run dev
```

Le projet utilise Next.js et TypeScript. Les scripts de test, de vérification
et les noms des variables d’environnement attendues sont décrits dans
[Exploitation et qualité](./docs/exploitation-et-qualite.md). Les intégrations
Google nécessitent une configuration propre à l’environnement. Ne partagez
jamais de secrets ou de valeurs `.env.local` dans la documentation ou le dépôt.

Les commandes qui écrivent dans des classeurs ou dossiers Google de production
doivent faire l’objet d’une approbation et d’un plan opératoire vérifié.
