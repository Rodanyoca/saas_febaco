# Reprise opérationnelle FEBACO — 24 novembre 2026

Mission documentaire uniquement. Aucune fonctionnalité désactivée, aucune donnée corrigée. Lecture statique du workspace ; aucun serveur, navigateur, build, test, benchmark, appel Google ou Vercel exécuté. Aucun commit, push, déploiement ou changement de configuration.

## Synthèse de reprise

Le programme suit DATA (données et règles), VISUAL (gestion et présentation publique), SHARED (collecte et échanges). La séquence retenue reste FEVOCO, puis FEBACO, puis COC/équipes nationales, puis apports fédéraux et référentiel commun Résultats. La clôture FEVOCO annoncée par le porteur ne vaut pas validation exhaustive de son code.

FEBACO dispose d'un socle **développé** pour le territoire, les six familles d'acteurs, les affiliations, les licences et les contrôles d'accès. Les identités, affiliations et licences sont stockées séparément. Les affiliations ont une détection de répétition exacte et de chevauchement ; les licences contrôlent le couple athlète–saison. Cela ne démontre pas la sûreté des créations concurrentes ni d'une reprise entre classeurs.

Les principaux écarts de cette phase sont : numéro à vie encore modifiable, inscription athlète limitée à l'identité, absence de preuve d'un raccordement public FEBACO, chargements transversaux de Compétitions et réponses Athlètes encore larges. Ne pas importer le modèle territorial ou la numérotation FEVOCO.

La mise en indisponibilité doit couvrir pages, API et consommateurs indirects. Masquer le menu laisserait actifs les appels du dashboard et du service national. Activités et Documents restent dans leur état actuel. Performance et équipes nationales ne font l'objet d'aucune refonte proposée.

## Base et provenance

Chemins réellement vérifiés sous `C:/Projets/SNDS-RDC/` :

| Rôle | Dépôt |
|---|---|
| Cible unique d'écriture | `data/monosport/febaco-managment` |
| Référence récente, lecture seule | `data/monosport/fevoco-managment` |
| Complément, lecture seule | `data/multisport/coc-managment` |
| Seul site trouvé sous VISUAL | `visual/coc-website` |

FEBACO : branche `main`, HEAD `47f8f00e74e4401cc1e41a275d87dbdf76f46966` (9 novembre, harmonisation de la connexion). L'analyse décrit **HEAD plus les changements locaux**, pas HEAD seul. Le dossier racine n'a pas été traité comme un dépôt Git commun.

105 entrées dans `git status --porcelain` au début de la lecture : modifications d'acteurs/API/fiches et Compétitions, suppressions de fichiers suivis, nouveaux services/tests, réorganisation documentaire, lockfile et fichiers d'environnement exemples supprimés. Les suppressions documentaires ont pour partie des correspondants sous `docs/archive/` ; ce rapprochement ne prouve pas que chaque contenu a été déplacé sans changement. `lib/licences.ts` n'avait pas de diff suivi, contrairement à `lib/actors.ts` et `lib/google-sheets.ts`.

Ces travaux précèdent cette mission. Leur auteur et leur intention ne peuvent pas être attribués par Git pour des fichiers non commités. Les guides datés du 4 novembre documentent déjà un état local modifié. Aucun nettoyage, restauration, staging ou attribution spéculative n'a été effectué. Ce dossier est le seul ajout de la mission.

Aucun `AGENTS.md` trouvé dans FEBACO, ses parents recherchés jusqu'à `C:/`, ni dans les sous-arbres applicatifs/documentaires recherchés. README et guides courants lus ; `CONTEXT.md` est supprimé dans le travail local et conservé sous `docs/archive/CONTEXT.md`. Les instructions FEVOCO ont été lues comme contexte de son dépôt : elles imposent notamment club terminal, absence d'équipe territoriale et règles volleyball ; elles ne définissent pas FEBACO. Les anciennes mentions de chemins `fevoco-cible` et `febaco-reference` ne remplacent pas les chemins vérifiés ici.

Les commandes Git de lecture FEVOCO ont été refusées par la protection d'appartenance du dépôt (`dubious ownership`). Aucune exception Git globale ni autre configuration n'a été ajoutée. Branche/SHA FEVOCO actuels non attestés ; les références ci-dessous sont celles des rapports. Production FEBACO et FEVOCO non vérifiée pendant cette mission.

## Statuts et preuves

| Statut | Sens dans ce dossier |
|---|---|
| préparé | Proposition documentée, sans développement de cette mission |
| développé | Comportement lu dans le code, sans déduction de conformité d'exécution |
| vérifié | Exécution documentée et datée, limitée à la base et au scénario indiqués |
| publié | Publication appuyée par une preuve identifiant la version ; distincte d'une observation actuelle |
| éprouvé en usage réel | Retour d'usage réel attribué à sa source ; ne certifie pas toutes les fonctions |

FEBACO est **éprouvé en usage réel selon le porteur**, notamment pour des événements et les compétitions ; aucun relevé d'événement ou de version n'a été contrôlé ici. L'historique Git comporte `23fa79a` (Collator), `880f675` (licences saisonnières et dashboard) et `ea348b6` (synthèse dashboard). Un intitulé de commit contenant « publish » ne suffit pas à établir **publié**.

Le guide `../exploitation-et-qualite.md` rapporte au 4 novembre **308/311 tests réussis**, avec échecs `ligue-athlete-indicator`, `ligue-detail-ville` et `team-name-refresh`. C'est une vérification historique documentée, pas un résultat courant. Aucune suite n'a été relancée ; tous les tests cités dans la carte sont des tests présents, non exécutés par cette mission.

## Références FEVOCO réellement retrouvées

Les chemins suivants sont relatifs à `data/monosport/fevoco-managment/`. Aucun rapport unique explicitement nommé « clôture FEVOCO » n'a été retrouvé dans l'inventaire documentaire ; les comptes rendus de fin de lots sont utilisés avec leurs limites.

| Référence | Apport et niveau de preuve |
|---|---|
| `CONTEXT.md`, `AGENTS.md` | Club terminal, affiliation historique, licence distincte de son numéro ; variantes sportives à préserver dans chaque dépôt |
| `docs/parcours-creation-athlete-complet.md` | Parcours coordonné, clé d'idempotence, reçus, prévalidation ; en-têtes relus le 18 novembre, recettes sur fixtures ; fin de lot explicitement sans publication |
| `docs/gestion-acteurs-affiliations-licences.md` | Gouvernance des éditions séparées, versions, réservations et reprise ; complément tombstone du 19 novembre cité par le rapport de création |
| `docs/correctif-reservations-affiliations-2026-11-18.md`, `docs/rattachement-licence-automatique-2026-11-20.md`, `docs/clubs-affiliation-versions-2026-11-20.md` | Pistes de reprise et gouvernance à examiner au niveau du protocole ; aucune transposition de numérotation |
| `docs/performance/audit-trois-blocs-2026-11-22.md` | Référence `7dbe9cde31738540c7d035d43ae12b27af305f4c` + changements locaux ; distinction explicite entre base locale et publiée ; régressions et recettes documentées |
| `docs/performance/optimisations-cpu-2026-11-23.md` | Référence `41f4eb0043cdddbf9bda8640c5b7a87052750a0e`, branche documentée `feature/competitions-fevoco` ; production observée avant lot `8e539ff`, `41f4eb0` en aperçu. Correctifs ultérieurs déclarés développés et vérifiés localement, sans publication dans ce lot |
| `docs/performance/cpu-blocks-2026-11-23/` | Mesures, validation et recettes conservées ; ne constituent pas une mesure CPU Vercel ou une preuve de production actuelle |

Le rapport du 23 novembre distingue lectures logiques et HTTP, CPU de processus et temps écoulé, et garde un scénario de cache de dates défavorable. Ce protocole de preuve est réutilisable. Ses gains ne sont pas attribuables à FEBACO. Aucun apport de communication publique FEVOCO n'est établi par les documents retrouvés ; ne pas l'annoncer comme livré.

## Lecture du dossier

- [Carte, sources et écarts](carte-et-matrice.md) : parcours, sécurité, charge, communication et comparaison.
- [Indisponibilité, lots et décisions](perimetre-et-lots.md) : proposition réversible et critères de recette.
- [Harmonisation de la connexion](connexion-harmonisation.md) : intervention ciblée ultérieure, autorisée séparément, avec vérifications et captures locales.

## Conclusion opérationnelle

Ordre recommandé : figer la provenance de travail, rendre Compétitions indisponible avec ses consommateurs, protéger le numéro à vie, coordonner l'inscription, harmoniser les lectures et erreurs puis raccorder Communication après identification des sources. Les habilitations et mesures accompagnent chaque lot.

Premier lot proposé : **base de reprise reproductible et périmètre Compétitions**. Il évite d'implémenter sur une base dont les changements préexistants ne sont pas attribués, puis rend concret le retrait temporaire sans perdre l'historique. Les seules décisions métier restantes portent sur la portée de l'action du 15 novembre, l'admissibilité initiale de licence, le rattachement à l'équipe dans l'inscription et le contenu public à maintenir ; voir le détail avant toute implémentation.
