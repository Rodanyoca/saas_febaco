# L4 — réponse explicite pour le tableau Athlètes

**Développé et vérifié localement ; non publié.** Base FEBACO `main`, `47f8f00e74e4401cc1e41a275d87dbdf76f46966`, avec les évolutions locales et L1–L3 préservés. FEVOCO et COC restent en lecture seule ; références et SHA dans l'[étude](../2026-11-27-cpu-fluidite/README.md). Aucun changement de donnée réelle, dépendance, configuration, commit, push ou déploiement.

## Contrat et fichiers

| Fichier | Adaptation |
|---|---|
| `lib/athlete-table.ts` | Liste explicite des champs et projection conservant les valeurs, leurs types et les champs absents ; type du tableau distinct de la fiche complète |
| `app/api/athletes/route.ts` | Projection uniquement si `view=table` et absence d'ID individuel ; appliquée après autorisation, lectures, enrichissement, recherche et tri existants |
| `app/dashboard/athletes/page.tsx` | Demande `/api/athletes?view=table` et utilise le type réduit ; affichage et orchestration L1 conservés |
| `tests/athlete-table.test.ts` | Contrat des champs, zéros initiaux, valeurs absentes, recherche, filtres combinés et tri |

**Le GET par défaut reste complet. Le GET individuel reste complet, même avec `id=…&view=table`.** Une valeur de `view` non reconnue conserve le comportement existant. Le paramètre vide `id` conserve son comportement de liste. Les erreurs, statuts HTTP et enveloppes restent identiques. Aucun changement du POST.

Champs autorisés, au maximum seize : `id`, `__key`, `nomComplet`, `nom_complet`, `prenom`, `nom`, `avatarUrl`, `sexe`, `dateNaissance`, `idNational`, `idFiba`, `statut`, `licenceNumero`, `licenceDisplay`, `licenceState`, `licenceAmbiguous`.

Ils couvrent les colonnes, initiales et replis du nom, carte mobile, âge, badges, liens de fiche, clé de ligne, recherche locale, filtres et tri des licences. Les champs optionnels absents ne sont pas inventés. Les identifiants et numéros avec zéros ne sont ni convertis ni renommés. Les coordonnées, observations, champs de passeport et autres champs de fiche ne sont plus sérialisés dans cette vue de tableau ; ils restent dans les réponses complètes autorisées.

La projection intervient **à la fin du traitement**. Normalisation des identités, catégorie d'âge, saison courante, index de licence et périmètre restent traités comme avant. Ce lot réduit le volume de réponse, pas la population lue dans Sheets ni le coût complet des transformations. Il n'ajoute aucun chargement par ligne et aucun cache de données personnelles.

## Vérifications

- Boucle rouge avant modification : `contract.cjs --baseline` échouait parce que `view=table` conservait les champs de fiche ; signal conservé dans `mesures/contract-failure.json`.
- **240 comparaisons** réussies : réponses par défaut inchangées, projection exacte des champs consommés, recherche, tris de licence, fiches connues/inconnues, ID vide, autre valeur de `view`, doublons, licence ambiguë, absence de saison et lecteurs fédéral/ligue/entente. Appels aux adaptateurs comparés exactement.
- **Neuf cas de refus** sur la vraie route et les gardes réels : sans session → 401, sans droits → 403, source de droits en panne → 503 ; avec GET complet, tableau et ID+table. **Zéro lecture métier** déclenchée dans ces cas. Sessions et annuaire simulés, aucune connexion réelle revendiquée.
- **14 tests ciblés** réussis : projection, filtres/tri, équivalence de la fiche individuelle avec ses doublons et droits, harmonisation des acteurs, interfaces d'historiques et coordinateur de reprise L1.
- **Dix scénarios navigateur** avec vrais composants et réponses synthétiques projetées par le helper réel : première liste, recherche et pagination, focus/visibilité, fiche et mutation mémoire du harnais, synthèse des licences, source lente, erreur/réessai, référence FEVOCO client, remontage contrôlé et carte mobile. Aucune erreur JavaScript. La liste demande bien `view=table`, la recherche/pagination locale n'ajoute pas d'appel, la reprise de liste et d'affiliations reste unique.
- Typage réussi après correction d'une annotation trop étroite dans le nouveau test de filtres. Le lint du dépôt est un alias du typage ; aucun lint distinct n'est revendiqué.
- **Build final réussi**, sortie 0 : compilation Next.js 16.2.0, typage intégré et génération des 50 pages statiques. Code de sortie et journal persistants dans `mesures/build-result.json` et `build.log`.

Le navigateur utilise un harnais avec styles simplifiés et route simulée ; ce n'est ni un parcours Next authentifié ni une validation visuelle des styles réels de production. La [capture mobile synthétique](browser/mobile.png) et les traces sont conservées. Les fiches du harnais reçoivent toujours les champs complets ; l'appel serveur et ses droits sont testés séparément. Le retour contrôlé par démontage React ne constitue pas une mesure du cache de navigation Next.

## Mesures locales du volume

Deux tailles déterministes : 128 et 1 024 athlètes, trois affiliations et licences par personne, 16 clubs. Services/API réels exécutés avec adaptateurs fermés en mémoire. Avant = copie exacte de la route avant L4, GET complet ; après = route implémentée, GET `view=table`. Réponse projetée vérifiée avant les temps et après chaque passage. Deux échauffements, neuf paires alternées par taille et scope, soit **108 échantillons**, génération et transpilation hors chronométrage.

| Périmètre, fixture de 1 024 athlètes | JSON complet → tableau, octets | Lectures logiques / plages, avant et après | Durée locale médiane avant → après, ms |
|---|---:|---:|---:|
| Fédéral | 1 018 842 → 329 948 | 4 / 5 | 16,33 → 14,09 |
| Ligue | 508 315 → 163 868 | 4 / 5 | 9,72 → 9,06 |
| Entente | 254 591 → 82 366 | 4 / 5 | 4,37 → 3,73 |

Ce sont des **octets JSON sérialisés**, pas des octets effectivement transférés après compression. Les lectures logiques sont des appels au service/adaptateur ; les appels externes Google réels sont nuls dans le diagnostic. Les données principales et leur licence arrivent toujours ensemble, sans appel supplémentaire pour remplir la colonne.

**Aucun gain CPU n'est revendiqué.** Les médianes CPU processus Windows sont fortement quantifiées : fédéral 16 → 16 ms, ligue 0 → 15 ms, entente 0 → 0 ms sur la grande fixture. Les valeurs défavorables sont conservées ; un zéro ne signifie pas zéro calcul. Les écarts de durée ne sont ni une attribution CPU Vercel ni une économie financière. Aucun benchmark local ne mesure le réseau réel, une session ouverte ou la production.

Les [échantillons bruts](mesures/benchmark.json) contiennent CPU, durée écoulée, médiane, Q1/Q3, minimum/maximum, taille JSON et appels logiques ; [tableau de mesures](mesures/benchmark-table.md). Node 24.16.0, ICU 78.3, Windows 10.0.26200 x64, 12 processeurs logiques, RAM totale 8 216 219 648 octets, libre 1 337 401 344 octets au relevé. Autres programmes utilisateur hors contrôle ; `loadavg` Windows ne prouve pas une machine inactive. Une seule opération lourde de cette mission à la fois. Horloge métier des fixtures figée au 26 novembre, mesures exécutées le 27.

## Build, reproduction et limites

La liaison outil s'est interrompue pendant une première invocation du build ; aucun succès n'en est déduit. Les trois processus de ce seul build ont été identifiés puis arrêtés après inspection autorisée, sans arrêter les serveurs de développement. Les empreintes des sources ont été revérifiées. La reprise avec journal persistant a ensuite échoué sur le téléchargement des polices Google Geist/Geist Mono existantes, dans le réseau restreint ; cet échec et son code 1 sont conservés dans `build-sandbox.log` et `mesures/build-sandbox-result.json`. Aucun remplacement de police, changement de configuration, bundler ou dépendance n'a été fait. La nouvelle tentative utilise l'accès réseau autorisé, avec journal et code de sortie persistants.

Commandes, successivement :

```powershell
node docs/performance/2026-11-27-l4-table/contract.cjs
node docs/performance/2026-11-27-l4-table/security.cjs
node --import tsx --test tests/athlete-table.test.ts tests/athletes-id-api.test.ts tests/actor-harmonisation.test.ts tests/actor-detail-licences.test.ts tests/resume-refresh.test.ts
node --max-old-space-size=1024 docs/performance/2026-11-27-l4-table/browser.cjs --assert-direct
node --max-old-space-size=768 docs/performance/2026-11-27-l4-table/benchmark.cjs
npm.cmd run typecheck
npm.cmd run build
node docs/performance/2026-11-27-l4-table/verify-lot.cjs --final
```

Pas de requête Observability Plus, observation de production ou nouvelle tentative de connexion métier. Aucune écriture Google Sheets/Drive. Restent à observer : parcours Next authentifié et styles réels desktop/mobile, volumes et compression réseau réels, comportement de retour/focus avec comptes fédéral et territorial. Aucune décision métier nouvelle et aucun changement de classeur nécessaires.

## Diff, préservation et retour arrière

Trois sources applicatives dans ce seul lot : route Athlètes, page de liste Athlètes et nouveau helper `lib/athlete-table.ts`. Nouveau test et diagnostics dans ce dossier. Les sauvegardes `route.before.txt` et `page.before.txt` sont les copies locales avant L4 ; aucun document ni travail préexistant n'est écrasé. [Patch incrémental exact](lot.patch).

Le contrôle de préservation vérifie les versions finales des sources L2/L3, le coordinateur et le panneau partagé L1, et que la page avant L4 correspond à la version finale L1. Les autres sources applicatives/configurations de FEBACO, FEVOCO et COC sont comparées aux empreintes de l'étude ; login et territoire sont préservés. État Git final et preuves : [preservation.json](mesures/preservation.json).

Retour arrière : vérifier `git apply --reverse --check docs/performance/2026-11-27-l4-table/lot.patch`, puis inverser ce seul patch après contrôle du contexte. Ne pas restaurer les fichiers depuis HEAD ; ne pas retirer le helper tant que ses imports existent. Aucun rollback de données. **Non publié**.

Prochain lot : **L5**, cohérence des lectures concurrentes et des invalidations, avec garantie de fraîcheur à spécifier et tests de course. Ne pas importer un cache FEVOCO/COC ou allonger un TTL sans cette vérification.
