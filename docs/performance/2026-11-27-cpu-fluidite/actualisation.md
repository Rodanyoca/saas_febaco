# Révalidation et complément du 27 novembre 2026

Cette édition poursuit l'étude du 26 novembre, sans refaire un audit général ni écraser ses preuves. Les dix livrables sont repris dans ce dossier ; leurs résultats historiques restent explicitement datés. Les ajouts actuels sont la comparaison des bases, la réexécution des contrôles hors réseau et une observation client plus précise des étapes HTTP/JSON/affichage.

## Base actuelle et réutilisation des preuves

`mesures/revalidation.json` atteste l'égalité des branches, SHA, chemins et empreintes de **1 239 fichiers d'application/configuration/ressources** répartis sur les trois dépôts : FEBACO 351, FEVOCO 507, COC 381. Les **37 documents de référence** et **10 scripts historiques** ont également le même contenu que celui identifié dans l'étude précédente.

Les changements locaux préexistants sont conservés : 186 entrées Git FEBACO au relevé, trois FEVOCO, sept COC. Ce sont des compositions locales, pas des versions de production. Les instructions propres à FEVOCO/COC restent consultées comme références en lecture seule ; aucune consigne de modification de ces dépôts n'est appliquée.

Par conséquent, les **26 séries / 234 échantillons CPU du 26 novembre** sont réutilisés comme preuves datées sur le même code. Il n'y a **pas de nouvelle campagne CPU** et aucune de ces valeurs n'est présentée comme un temps mesuré le 27. Leurs fixtures, horloge métier figée, échauffements, neuf passages, paires alternées et distributions sont inchangés. Les résultats CPU faibles ou quantifiés à zéro restent conservés et limités par la résolution Windows.

`mesures/checks.json` est une **nouvelle exécution le 27** : 11 groupes réussis, dont les 90 comparaisons d'équivalence, les scénarios vides/orphelins/doublons, scopes, refus, session révoquée/inactive, cache froid/chaud/invalidation, panne source, dashboard et mutation **mémoire**. Aucun compte réel, cookie réel ou classeur écrit.

## Complément de chronologie

`scripts/browser-precise.cjs` réutilise les vrais composants et le harnais fermé existant. Il ajoute seulement dans le processus de diagnostic :

- un identifiant de requête pour rattacher correctement une réponse ou une annulation à son déclenchement ;
- le moment `fetch-response`, distinct du moment `json-ready` après `Response.json()` ;
- une corrélation avec le premier état visible suivi après ce JSON.

Les neuf scénarios clients ont été rejoués le 27, sans erreur JavaScript. Les 51 requêtes de ces scénarios (toutes catégories API de fixture confondues) ont une chronologie conservée, y compris celles annulées. Voir [table détaillée](chronologie-mesuree-27.md) et [phases brutes](mesures/browser-phases.json).

Exemple de première ouverture FEBACO : JSON Athlètes exploitable à **545,80 ms**, premier état utile classifié à **701,30 ms** dans le harnais, soit **155,50 ms** entre les deux. Cette différence inclut ordonnanceur, traitements et rendu du harnais ; elle n'est ni du CPU Vercel ni une attribution certaine à React. Les délais des API sont injectés, les composants ne tournent pas derrière le vrai proxy/serveur Next et les identités FEVOCO sont déjà fournies en props. **Aucun classement de vitesse entre applications n'est déduit de ces valeurs.**

## Ce qui est confirmé à nouveau

1. **Liste** : premier affichage utile après une seule réponse contenant identités et informations de licence. Pas de seconde requête de licence par ligne. Aucun état vide prématuré échantillonné à la première ouverture.
2. **Reprise de liste** : `focus` puis `visibilitychange` en tâches distinctes déclenchent deux GET Athlètes, avec annulation d'un consommateur et tableau remasqué. Le signal cible anti-duplication reste rouge, comme attendu sans correctif.
3. **Fiche** : identité puis historiques ; la fiche utile est donc initialement partielle. Le focus relance deux GET affiliations et remet le résumé territorial en chargement. Si leur signature finale est identique, aucune nouvelle lecture de licences n'est déclenchée par cette signature.
4. **Mutation de fixture** : le POST simulé confirmé provoque la relecture de l'historique ; ce dernier repasse en chargement alors que l'identité reste visible. Une mutation réelle n'est pas nécessaire pour constater cette transition de composant.
5. **Travail serveur** : sur le code identique, les historiques et l'admissibilité gardent leurs transformations globales avant sélection. Le prototype de filtre précoce reste un outil d'étude, pas un correctif intégré.

Le code de sortie **1** de `browser-precise.cjs --assert-direct` correspond à `REFRESH_DUPLIQUE`, après collecte des neuf scénarios. Il démontre que le contrat cible n'est pas satisfait ; il n'est pas masqué comme une validation verte de l'application.

## Réponses aux critères de sortie

| Critère | Réponse et niveau de preuve |
|---|---|
| Origine de chargement → incomplet → rechargement | D+B : cascade d'identité puis secondaires, listeners de reprise doublés et réinitialisations/masquages. La succession exacte initiale complète rapportée reste non reproduite en navigation authentifiée. |
| Observé / hypothétique | B : neuf scénarios sur fixtures ; C : services injectés ; D : structures et dépendances. Fréquence réelle, volumes réels, cause complète en production et chaleur des caches restent E. Aucun nouveau niveau A. |
| Différences FEVOCO pertinentes | Identités serveur indépendantes de la promesse de licences, sélection de fiche locale dans le même parent de liste, historique néanmoins asynchrone. Pas de conclusion de vitesse globale. |
| Premier travail serveur inutile étayé | Mapper et `Intl.DateTimeFormat` pour toutes les licences avant filtre individuel ; 3 072 constructions pour trois licences ciblées sur la fixture, contre trois dans le prototype. |
| Appels évitables sans sacrifier la fraîcheur | Reprises compatibles doublées ; partages single/batch compatibles à spécifier avec barrières fresh. Aucun retrait de contrôle, aucune suppression automatique des lectures de confirmation ou de saison. |
| Premier lot | L1 : dédupliquer les intentions de reprise et séparer initial/relecture/secondaires. L2 ensuite : filtres précoces individuels, dans un lot serveur distinct. |
| Recette d'amélioration | Signal cible rouge → vert, invariants de session/périmètre, même données et neuf paires pour le travail serveur ; observation Next authentifiée à conditions comparables. |
| Optimisations préservées | Collator partagé, `athletesById` précoce, index de licence de saison, filtrage des membres de club avant identités, options d'identité ciblées et préchargées, synthèse dashboard compacte, barrières des modules indisponibles. `view=table` n'est pas présent dans la route courante : aucune disparition nouvellement inventée. |
| Preuves manquantes | Projet/équipe/alias/deployment/SHA actuellement servi, logs bornés récents, CPU actif Vercel et parcours authentifié comparatif. Les déploiements historiques ne les remplacent pas. |

## Ordre et décisions

Le [backlog](backlog.md) conserve cinq objectifs séparés : orchestration L1, travail individuel L2, agrégation L3, volume L4, lectures/cohérence L5 ; sécurité/fraîcheur S demeure un garde-fou. Le premier lot est justifié par une reproduction précise, sans nouvelle décision métier.

Aucune décision métier nouvelle bloquante : les actions identité/affiliation/licence restent séparées, le numéro à vie et l'unicité par saison sont déjà fixés. Il reste des choix techniques à spécifier (clé de contexte autorisé, refresh en vol et sémantique fresh), pas une autorisation d'implémenter pendant cette étude.

Les validations manuelles restantes sont détaillées dans [recette.md](recette.md) : une consultation authentifiée normale, initiateurs document/RSC/API, retour réel, focus et visibilité, refus/scopes avec comptes existants ; mutations seulement en test isolé. Ne pas produire un trafic automatisé répété en production.

## Exécutions actuelles

```powershell
node docs/performance/2026-11-27-cpu-fluidite/scripts/revalidate.cjs
node --max-old-space-size=768 docs/performance/2026-11-27-cpu-fluidite/scripts/checks.cjs
node --max-old-space-size=1024 docs/performance/2026-11-27-cpu-fluidite/scripts/browser-precise.cjs --assert-direct
node docs/performance/2026-11-27-cpu-fluidite/scripts/assemble.cjs
```

La troisième commande doit actuellement échouer sur le seul contrat cible `REFRESH_DUPLIQUE`. Les copies d'archives et les mesures initiales du 26 restent intactes ; l'assemblage n'écrase aucune preuve actuelle. Aucun build, installation, modification applicative, changement de cache/timeout/sécurité, écriture Google, commit, push ou déploiement.

## Observation de production

Authentification CLI confirmée après reprise réseau autorisée ; métadonnées non obtenues à cause d’une assertion native Windows. Version servie, alias et SHA restent non vérifiés. Voir [production-limite.md](production-limite.md). Aucun journal ni métrique CPU interrogé.
