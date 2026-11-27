# Livraison de l'état applicatif FEBACO — 27 novembre 2026

Périmètre demandé : ensemble applicatif local, comprenant les harmonisations login, territoire, acteurs, affiliations, licences, dashboard et les lots de performance L1–L5. Aucun changement de données Google réel.

Base locale : `main`, `47f8f00e74e4401cc1e41a275d87dbdf76f46966`. Référence distante vérifiée : `origin/main`, `71c698136528dd37bae15fcfc03a001dd9f1eea6`. Les historiques divergent, avec ancêtre commun `880f675612e5ea091a6aee969ce037fae805c242`. La livraison est donc préparée sur **`livraison/febaco-harmonisation-l1-l5-20261127`**, sans écraser ni fusionner silencieusement la branche distante. Ce n'est pas une intégration sur `main` ni une preuve de production.

## Vérifications

- Build final de l'ensemble applicatif réussi au lot L5, typage intégré et génération de 50 pages statiques, sortie 0. Les sources applicatives sont préservées depuis cette validation.
- Contrôles propres à L1–L5 : voir les rapports [L1](performance/2026-11-27-l1-reprises/README.md), [L2](performance/2026-11-27-l2-services/README.md), [L3](performance/2026-11-27-l3-synthese/README.md), [L4](performance/2026-11-27-l4-table/README.md), [L5](performance/2026-11-27-l5-lectures/README.md).
- Suite complète exécutée sur 79 fichiers en série : **388 tests, 383 réussis, cinq échecs, aucun annulé ou ignoré**. Cette suite n'est pas présentée comme entièrement verte.

Les cinq échecs sont des assertions textuelles de présentation : deux dans `tests/athlete-detail-category.test.ts`, une dans `tests/club-detail-athlete-category.test.ts`, une dans `tests/movement-navigation.test.ts`, une dans `tests/national-teams-quota.test.ts`. Ils portent sur catégorie/identifiants de fiche, ancien contenu de la page Licences et ancien appel du dashboard. Les fichiers applicatifs concernés ont été comparés aux empreintes de l'étude avant L1 : ils sont identiques. Ces échecs précèdent donc les lots de performance ; ils ne sont ni masqués ni supprimés pour publier. Ils restent à réconcilier avec les contrats des harmonisations avant intégration sur `main`.

Les recettes authentifiées réelles (desktop/mobile, rôles territoriaux, retour/focus et parcours Next complet), la version de production et le CPU Vercel restent non vérifiés. Aucun gain financier revendiqué à partir des mesures synthétiques.

## Fichiers laissés locaux

Fichiers d'environnement et leurs suppressions locales, fichier de workspace, `debug.log`, scripts locaux d'activation/réinitialisation d'utilisateurs et dossier temporaire de préparation. Ils ne font pas partie du commit. Les candidats publiés ont été inspectés sans afficher de valeurs secrètes : pas de clé privée, token GitHub ou fichier de compte de service détecté. Les adresses des fixtures sont réservées aux tests ; une adresse de métadonnées de dépendance déjà présente dans le lockfile n'est pas une donnée métier nouvelle.

Les documents, scripts de diagnostic et preuves synthétiques du périmètre sont inclus. Les journaux de la suite complète restent dans le dossier temporaire local ; le présent rapport en conserve le résultat sans exporter leurs corps d'assertion.
