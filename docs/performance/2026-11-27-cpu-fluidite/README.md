> Édition révalidée le 27 novembre 2026 : sources applicatives, 37 documents de référence et scripts historiques identiques à la base mesurée. Les mesures CPU ci-dessous restent celles du 26 novembre, non relancées ni présentées comme nouvelles. Les 11 groupes de contrôles et les neuf scénarios clients ont été rejoués le 27 ; voir [actualisation](actualisation.md). Aucun correctif applicatif.

**Complément actuel :** [révalidation et critères de sortie](actualisation.md), [réponse HTTP → JSON exploitable → affichage](chronologie-mesuree-27.md), [empreintes actuelles](mesures/revalidation.json). Les preuves CPU et les constats historiques restent datés du 26 ; les nouvelles observations de composants sont datées du 27.

# FEBACO — étude CPU et fluidité — révalidation du 27 novembre 2026

**Étude préparée et diagnostics vérifiés localement. Aucun correctif applicatif développé ou publié dans cette mission.** Les scripts et documents sont nouveaux ; les applications FEBACO, FEVOCO et COC restent intactes. Aucune écriture Google, aucun build complet, commit, push ou déploiement.

## Trois constats principaux

1. **Les reprises de visibilité sont redondantes et remasquent le contenu.** Dans la liste FEBACO, `focus` et `visibilitychange` incrémentent chacun la révision. Deux événements espacés de 30 ms dans le navigateur isolé déclenchent deux GET `/api/athletes` ; le premier peut être annulé côté client et le tableau est masqué pendant la relecture. Ce mécanisme est reproduit, mais sa fréquence en navigation authentifiée reste inconnue. La succession exacte « chargement → vide → chargement » n'a pas été reproduite lors de la première ouverture testée : elle ne doit pas être présentée comme démontrée universellement.
2. **Le détail est volontairement progressif, mais ses services individuels travaillent trop largement.** Identité d'abord, puis affiliations et historique de licences : cela explique une fiche utile encore incomplète. Le lecteur de licences enrichit toutes les lignes avant son filtre d'athlète ; celui des affiliations fait aussi le filtre individuel après le mapper. L'admissibilité d'une seule personne compte les affiliations actives de toute la population avant de sélectionner cette personne. Ces coûts sont établis et mesurés sur les vrais services injectés.
3. **La référence FEVOCO orchestre différemment, sans être démontrée plus rapide en production.** Elle conserve la liste dans `AthletesClient` lorsqu'elle ouvre une fiche locale, fournit les identités depuis le serveur et résout une promesse de licences séparée. Son historique détaillé reste aussi chargé à l'ouverture de la fiche. Les caches chauds et les volumes réels des trois applications ne sont pas connus. Les travaux COC apportent surtout des modèles de projection, regroupement et clôture des lectures en cours ; leur cache ne doit pas être copié globalement.

## Bases et statut des preuves

| Dépôt | Branche locale | HEAD | Changements locaux au relevé |
|---|---|---|---:|
| FEBACO — `C:/Projets/SNDS-RDC/data/monosport/febaco-managment` | `main` | `47f8f00e74e4401cc1e41a275d87dbdf76f46966` | 186 entrées, y compris le nouveau dossier documentaire déjà créé lors du relevé |
| FEVOCO — `C:/Projets/SNDS-RDC/data/monosport/fevoco-managment` | `feature/competitions-fevoco` | `2c437e30b21faf793f018b1084b1eaf644e9341f` | 3 |
| COC — `C:/Projets/SNDS-RDC/data/multisport/coc-managment` | `design/coc-febaco-visual-20261019` | `710528f9bb2914110ccef68addc26c797f52d292` | 7 |

Les états complets et empreintes de 351 / 507 / 381 fichiers d'application, configuration et ressources se trouvent dans [bases-before.json](mesures/bases-before.json). FEBACO comprend les évolutions locales Login, territoire, acteurs, affiliation et licences ; HEAD seul ne représente pas cette composition. FEVOCO comprend la modification préexistante de `athlete-transfers-panel.tsx`, un document d'étude et `debug.log`. COC comprend notamment `tsconfig.tsbuildinfo` et des artefacts de vérification existants. Rien n'est réinitialisé.

**Production actuelle non vérifiée pour les trois dépôts.** L’authentification CLI a réussi après autorisation réseau, mais la lecture des métadonnées a échoué sur une assertion native Windows. Aucun projet, alias ou SHA servi n’est déduit de cet échec. Voir [limite de production actuelle](production-limite.md). Les publications anciennes restent historiques.

Niveaux employés dans tous les livrables : **A** mesuré en production pendant cette étude ; **B** observé en navigateur (ici composants réels sur fixtures isolées, indiqué explicitement) ; **C** mesuré/exécuté localement sur le vrai service et adaptateurs simulés ; **D** établi par le code ; **E** hypothèse. **Aucun niveau A nouveau.** Les constats de rapports anciens ne sont pas promus au niveau A actuel.

## Premier lot recommandé

**L1 — Orchestration des reprises et contrat d'affichage**, avant tout nouveau cache : une seule intention de relecture pour une reprise de visibilité, distinction initialisation/rafraîchissement et gestion cohérente des sections. Le défaut est reproductible par un signal rouge précis ; réduire ces relances évite aussi du travail serveur sans sacrifier de contrôle. Le maintien d'anciennes données n'est autorisable techniquement que dans le même contexte de session/périmètre confirmé ; sur refus, changement de contexte ou absence de garantie, elles doivent être retirées.

Puis **L2 — Réduire le travail des lecteurs individuels** (prototypes équivalents mesurés), **L3 — Réduire le travail de synthèse**, **L4 — Projection explicite du tableau**, et **L5 — Coalescence/courses des lectures brutes**. La sécurité/fraîcheur **S** reste une piste séparée, jamais un budget à réduire. Ordre et critères : [backlog](backlog.md).

## Mesures et limites

- Deux volumes déterministes : **128 et 1 024 athlètes**, chacun avec trois affiliations et trois licences historiques, 16 clubs. Aucun volume réel de classeur collecté.
- **9 passages** par scénario retenu, après deux échauffements. Les quatre prototypes sont comparés par neuf paires à ordre alterné, sur les mêmes données et sorties strictement identiques ; génération/transpilation/vérification/sérialisation de contrôle hors chronométrage. Les réponses JSON du handler lui-même restent incluses dans son coût, conformément à son contrat.
- Exemple à 1 024 athlètes / 3 072 licences : historique connu, durée locale médiane **626,17 ms → 2,56 ms** dans le prototype ; dix lectures logiques dans les deux cas. Ce n'est ni une latence Google ni une économie Vercel. Le CPU médian du courant est **578 ms** ; les faibles durées CPU des prototypes sont sous la résolution pratique de l'horloge Windows (certains médianes à zéro), jamais interprétées comme « zéro CPU ».
- La liste fédérale retourne **1 018 842 octets JSON synthétiques** via le handler courant. Volume non compressé, pas un volume transféré observé. Les agrégats réutilisent encore des DTO et synthèses non consommés.
- Vérifications fonctionnelles : **11 groupes**, dont **90 comparaisons d'équivalence**, erreurs, garde sans session/sans droits, scopes ligue/entente, révocation et compte inactif synthétiques, annuaire, cache et mutation mémoire. Le navigateur collecte **neuf scénarios** à délais injectés ; ses temps ne comparent pas les services de production FEVOCO et FEBACO.
- Le contrat cible `browser.cjs --assert-direct` est **rouge attendu** sur `REFRESH_DUPLIQUE` : cette mission doit préparer le correctif, pas le réaliser. Les scénarios fonctionnels et traces sont conservés malgré cette sortie 1.
- Charge des autres programmes non contrôlée ; aucune autre opération lourde de cette étude en parallèle du benchmark. Windows `loadavg` ne permet pas d'attester une machine au repos. Aucun chiffre mensuel ou gain Vercel extrapolé.

## Dossier de livraison

1. [Registre documentaire](registre-documents.md), empreintes et 37 références.
2. [Cartographie](cartographie.md) des sources, consommateurs, sécurité et opérations.
3. [Chronologies Athlètes/Licences](chronologies.md), modèle serveur et observations navigateur.
4. [Matrices FLUIDITÉ et CPU, comparaison FEVOCO/COC](matrices.md).
5. [Protocole et mesures](mesures.md), [échantillons bruts](mesures/benchmark.json), [table complète](mesures/benchmark-table.md), [vérifications](mesures/checks.json), [traces navigateur](mesures/browser/results.json).
6. [Caches et invalidations](caches.md).
7. [Backlog directement exploitable](backlog.md).
8. [Recette et observation authentifiée restante](recette.md).
9. [Décisions, inconnues et limites](decisions-inconnues.md).
10. [Scripts reproductibles](scripts/), fixtures purement synthétiques ; [préservation finale](mesures/preservation.json).

**Aucune décision métier bloquante nouvelle.** Les règles confirmées de séparation des actions, numéro à vie, unicité par saison et clôture de l'ancienne affiliation sont conservées. Restent une observation authentifiée comparable, la version réellement servie et les métriques de plateforme autorisées.
