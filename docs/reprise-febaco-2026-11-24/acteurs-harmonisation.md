# Harmonisation du bloc Acteurs — 24 novembre 2026

## Base et preuves avant adaptation

FEBACO `main`, `47f8f00e74e4401cc1e41a275d87dbdf76f46966`. Référence FEVOCO en lecture seule : `feature/competitions-fevoco`, `2c437e30b21faf793f018b1084b1eaf644e9341f`. Les modifications locales antérieures (notamment projections de licences, niveaux/grades/spécialités, formulaires d'identité et lots Login/Territoire) sont conservées. Une copie des sources avant ce lot et le statut initial sont conservés localement sous `.next/cache/actors-delivery/` pour établir le diff propre au lot.

Sources documentaires : `docs/modules/acteurs-affiliations-licences.md`, `docs/securite-et-acces.md`, `docs/exploitation-et-qualite.md`, précédent état des lieux de ce dossier ; FEVOCO `docs/gestion-acteurs-affiliations-licences.md`, `docs/parcours-creation-athlete-complet.md` et rapports CPU des 16/22/23 novembre. La documentation décrit des intentions et réalisations ; elle ne prouve pas leur publication. Aucun état de production contrôlé ici.

Avant modification : 36 tests ciblés exécutés avec succès (acteurs, fiches/licences, listes des cinq familles licenciées et API athlètes). Tests de mutations avec adaptateurs simulés, sans écriture réelle.

## Matrice d'écart et adaptation retenue

| Parcours / capacité | FEVOCO actuel | FEBACO avant lot | Preuve / fichiers | Classe | Adaptation retenue | Variante préservée / validation |
|---|---|---|---|---|---|---|
| Cinq listes licenciées | Recherche, filtres, tri local, cartes mobiles | Projections de licences déjà présentes ; cartes seulement athlètes ; erreurs sans reprise | FEVOCO `components/{athletes,coachs,officiels,arbitres,medecins}/*`; FEBACO `app/dashboard/<famille>/page.tsx` | Visuel / ergonomie | Cartes mobiles communes, reprise des lectures, aucun appel lors du tri local | Licences saisonnières athlètes, périodiques autres familles ; test navigateur simulé |
| Autres acteurs | Liste filtrable et fiche d'identité | Échecs HTTP silencieux, aucun chargement visible | `app/dashboard/autres/page.tsx` | Fonctionnel | Chargement, erreur explicite, reprise, filtres et tri local | Pas d'affiliation artificielle |
| Fiches des six familles | Identité et coordonnées séparées des opérations | Sections et onglets déjà présents ; erreurs de lecture confondues avec absence | `app/dashboard/<famille>/[id]/page.tsx` | Fonctionnel | Distinguer erreur / introuvable et permettre réessai | Médias, onglets et historique existants conservés |
| Création / modification | Panneau latéral, dates JJ/MM/AAAA, saisie groupée | Panneau 2xl existant ; dates natives ; référentiels sans verrou de chargement | FEVOCO `coach-form-dialog.tsx`; FEBACO `components/dashboard/actor-editor.tsx` | Visuel / fonctionnel | Dates locales, erreurs liées aux champs, chargement/reprise des options, verrou de soumission | POST/PUT et identifiants historiques FEBACO inchangés |
| Contrat identité | Dates et identifiants normalisés | Alias délivrance passeport absent ; date invalide possible côté service | `lib/actors.ts` | Contrat / mapping | Normalisation et validation de dates, alias physique explicite, refus de doublon d'ID en modification | Pas de migration ni modification des en-têtes ; fixtures |
| Sexe absent / autre | Valeurs distinctes | Certaines listes convertissent tout en M | Pages listes et `normalizeActor` | Contrat / présentation | Préserver Autre et absence, sans donnée inventée | Test unité et navigateur |
| Permissions | Contrôles serveur et périmètres | Gardes, session fraîche et filtrage territorial présents ; bouton sur seul rôle fédéral | `lib/auth/guard.ts`, `lib/auth/territorial-scope.ts`, `app/api/_actor-write.ts` | Ergonomie / sécurité | Bouton réservé ADMIN fédéral ; gardes serveur conservées | Pas de droits ajoutés ; tests sécurité existants |
| Inscription coordonnée | Orchestration identité/affiliation/licence et idempotence | Modèles FEBACO affiliés à une équipe, non au club FEVOCO | Documentation et `lib/affiliations.ts` | Variante / décision | Ne pas copier cet orchestrateur dans ce lot | Définir équipe et admissibilité avant un lot dédié |
| Numéro licence / mouvement | Allocation FEVOCO liée aux mouvements | Numéro FEBACO à vie | Documentation métier et services licences | Variante légitime | Aucune adaptation des règles de licence | Identité seule ne modifie ni affiliation ni licence |
| Suppression / concurrence | Versions et tombstones FEVOCO | Contrat FEBACO différent | FEVOCO `record-management`, services FEBACO | Hors périmètre | Aucune nouvelle suppression ni verrou global copié | Risque de concurrence non résolu par une copie visuelle |
| Charge | Collator et projections, chargement ciblé | Collator/projections et filtre individuel déjà intégrés | `lib/athlete-sort.ts`, API listes, `lib/coach-licence-index.ts` | Optimisation ciblée | Réutiliser Collator ; garder appels ciblés, pas de nouveau cache | Aucun gain Vercel revendiqué |

## Plan d'exécution

1. Durcir le contrat dates/alias sans changer les feuilles : fixtures invalides, dates historiques et préservation des identifiants.
2. Harmoniser le panneau commun : chargement/réessai des référentiels, clavier, erreurs associées, dates, verrouillage ; conserver les extras et callbacks.
3. Harmoniser les six listes et les états des fiches : recherche/tri/pagination locaux et cartes mobiles ; aucun succès simulé.
4. Tests ciblés et sécurité, typage/lint déclaré, build séquentiel puis recette locale avec API simulées. Compléter ci-dessous les résultats réellement obtenus et le manifeste du lot.

## Dépendances et décisions restantes

Les sources restent les blocs `acteurs`, `referentiel`, `affiliations`, `licences` configurés localement. `ATHLETES`, `COACHS`, `OFFICIELS`, `ARBITRES`, `MEDECINS`, `AUTRES` sont les feuilles d'identité ; référentiels SEXES, NIVEAUX_COACH, GRADES_ARBITRES, SPECIALITES_MEDECINS, TYPES_AUTRES_ACTEURS. Les consommateurs territoriaux, équipes, affiliations, licences et compétitions gardent leurs identifiants et contrats. Aucun classeur ni en-tête modifié. Pas d'inférence de concordance avec la production.

Décision métier uniquement pour une future inscription coordonnée : équipe cible FEBACO et règles d'admissibilité de licence. Impact : empêche de copier le parcours club FEVOCO sans altérer le modèle. La licence à vie et la distinction identité/affiliation/licence sont déjà validées, à préserver.

## Réalisation du lot

**Implémenté / développé** : les six listes utilisent des cartes mobiles communes ; les tableaux, filtres combinés, tris et projections de licences préexistants sont conservés. Les erreurs de lecture ont une action Réessayer et ne se présentent plus comme des listes vides. La table reste montée pendant les reprises pour conserver son état local. Aucune persistance nouvelle de cet état entre navigations n'est annoncée.

Le panneau commun conserve sa largeur 2xl, ses groupes et son contrat POST/PUT. Il charge ses référentiels à l'ouverture, bloque l'enregistrement pendant leur chargement/indisponibilité, permet leur reprise, annule les lectures obsolètes, associe les erreurs aux champs et restaure le focus au bouton à la fermeture. Dates au clavier numérique, affichées JJ/MM/AAAA et normalisées côté service via `lib/compact-date.ts` ; calendrier réel, naissance future et chronologie du passeport contrôlés. La section Passeport vide des autres acteurs n'est plus affichée. Les boutons de saisie sont masqués pour les VIEWER et profils territoriaux ; cela ne remplace pas les autorisations serveur.

Les fiches distinguent panne de lecture et acteur introuvable. Les en-têtes avec photo passent en disposition verticale sur mobile, sans débordement. Les opérations de médias et onglets existants restent raccordés. L'historique de licence athlète est demandé à l'ouverture de son onglet et expose l'indisponibilité avec reprise ; un changement de champ d'identité n'est plus une dépendance de cette lecture. Les erreurs de l'historique des mandats officiels ne sont plus présentées comme une absence de mandat.

**Contrats corrigés** : alias `date_de_delivrance_passeport` / `date_delivrance_passeport` ; dates canoniques dans les mutations ; absence de sexe conservée au lieu d'une valeur inventée ; identifiant principal ambigu refusé en modification. La mutation utilise la ligne retournée par l'adaptateur après confirmation de `values.update`, avec invalidation existante du cache ; elle ne relit plus toute la feuille après cette confirmation. Identifiant principal, zéros initiaux, champs omis, numéros national/international distincts et identifiants de références restent préservés.

**Charge** : une lecture logique d'identité après écriture est retirée du service (hors lectures internes de l'adaptateur et référentiels). Le Collator est réutilisé. Aucune lecture Google nouvelle, aucun cache persistant de données personnelles, aucune réduction de contrôle de sécurité. Appels externes, CPU processus/Vercel, durée réseau et volumes de réponse n'ont pas été mesurés ; aucun gain chiffré revendiqué.

## Validation et limites

- Base avant lot : 36 tests ciblés réussis.
- Première vérification étendue : 67 tests réussis, incluant les nouvelles fixtures, les listes/API, licences et gardes de sécurité.
- Recette Acteurs : **32 scénarios réussis**, aucune erreur JavaScript, API et navigation simulées. Listes des six familles en 1440×1000 et 390×844 ; valeurs initiales des six éditions, panneaux en mobile, fermeture par Échap et restauration du focus ; référentiels indisponibles/reprise, erreur serveur près du champ, une seule requête pour deux soumissions simultanées ; pagination bornée après recherche locale, absence d'appel supplémentaire pendant cette recherche ; erreurs de fiches et de listes avec reprise, distinction vide/aucun résultat, boutons masqués VIEWER/territoire, historique athlète différé. [Résultats](acteurs-preuves/resultats.json).
- `npm.cmd run lint` / typage réussis (`lint` appelle uniquement `tsc --noEmit`, sans linter indépendant).
- Premier build Turbopack interrompu pendant son contrôle de types pour maîtriser la mémoire. Builds normaux ensuite bloqués par Google Fonts : EACCES dans le bac à sable, puis ENOTFOUND hors bac à sable. La génération séparée Next.js a également échoué sur le renommage de `proxy.js` ; aucun correctif du framework appliqué.
- Un build Webpack complet hors ligne a ensuite réussi, avec TypeScript et génération des 49 pages. Les téléchargements de polices y sont simulés par `NEXT_FONT_GOOGLE_MOCKED_RESPONSES`, uniquement dans le processus de validation : vrais fichiers Latin Geist et Geist Mono déjà disponibles dans `.next/static/media` de FEVOCO, copiés sous `.next/cache/actors-delivery/fonts`. Aucun changement de `next.config`, dépendance, `.env` ou style global. Le build normal avec récupération réseau des polices reste non vérifié. Les dernières reprises de validation sont consignées dans le complément de clôture ci-dessous.

Les captures FEVOCO rendent son vrai `CoachsClient` sur fixtures, avec React partagé, navigation simulée et CSS global issu du build FEBACO : elles servent à comparer la structure, pas à certifier le shell ni la production FEVOCO. Les 20 captures locales sont sous `acteurs-preuves/`, notamment [liste mobile](acteurs-preuves/coachs-mobile.png), [liste ordinateur](acteurs-preuves/coachs-desktop.png), [édition mobile](acteurs-preuves/athletes-edition-mobile.png) et [référence FEVOCO](acteurs-preuves/fevoco-coachs-desktop.png).

**Non vérifié** : session réelle, écriture Sheets, upload Drive, rendu du shell connecté réel et production. Les mutations sont vérifiées avec adaptateurs simulés ; aucun acteur de test créé dans les classeurs. Le schéma effectif actuel des six feuilles n'a pas été relu pendant ce lot. Aucune modification de classeur n'est nécessaire au diff livré. Le contrat existant refuse explicitement une observation non vide dans les cinq familles dont les en-têtes déclarés ne comprennent pas `observations` ; vérifier les en-têtes réels avant un éventuel lot permettant ce champ. Aucun en-tête ajouté automatiquement.

**Bloqué par une décision métier pour un lot distinct** : inscription coordonnée FEBACO (équipe cible et admissibilité). Pas de copie des mouvements/numérotation, suppression, tombstones ou verrou global FEVOCO. Une panne de transport survenue après une écriture sans réponse reste une issue indéterminée : pas de nouvelle garantie d'idempotence transactionnelle ou de concurrence, et aucune relance automatique de mutation.

**Non publié / non éprouvé en usage réel** : aucun commit, push, déploiement ou modification de données réelles. Les règles de licence à vie, affiliations et habilitations FEBACO restent inchangées.

## Diff et retour arrière

Le [manifeste](acteurs-fichiers.txt) liste les fichiers de code/tests/recette du seul lot ; le [patch](acteurs-lot.patch) est calculé contre les copies de début de cette mission, et non contre HEAD qui contient d'autres changements locaux. Les [statistiques](acteurs-diff-stat.txt) excluent donc les travaux préexistants. La recette Login reçoit seulement la lecture des CSS des deux sorties Next.js (Webpack et Turbopack) ; ses sources applicatives ne sont pas modifiées.

Pour revenir sur ce seul lot : sauvegarder l'état courant, contrôler `git apply --reverse --check --ignore-whitespace docs/reprise-febaco-2026-11-24/acteurs-lot.patch`, puis appliquer le patch inverse uniquement si ce contrôle passe et qu'aucune évolution intermédiaire ne doit être conservée. Ce contrôle a été exécuté sans appliquer l'inverse. Ne pas utiliser reset/clean ni restaurer globalement les fichiers déjà modifiés avant la mission. Les documents et captures sont séparés du patch applicatif et peuvent être archivés indépendamment.

## Complément de clôture

- Dernières sources applicatives : build complet `npm.cmd run build -- --webpack` **réussi**, TypeScript inclus et 49 pages générées, avec les seules réponses Google Fonts simulées décrites plus haut. Aucun artefact de ce build hors ligne n'est publié.
- Non-régression du login sur ce dernier build : `node scripts/verify-login-ui.cjs`, **11 scénarios réussis**, aucune erreur JavaScript. Toutes les tentatives de connexion sont simulées ; aucune réussite réelle revendiquée. Serveur de recette et navigateur arrêtés à la fin.
- **111 tests réussis**, 0 échec, exécutés séquentiellement par `tsx --test --test-concurrency=1` : `actor-harmonisation`, `actors`, `athletes-id-api`, `athletes-current-season-api`, `actor-detail-licences`, `coachs-list-licences`, `arbitres-list-licences`, `medecins-list-licences`, `officiels-list-licences`, `actor-licences`, `actor-licences-routes`, `affiliations`, `licences`, `coach-licence-index`, `territorial-profile`, `territorial-read-api`, `auth/guard`, `auth/security` (fichiers sous `tests/`, suffixe `.test.ts`). Toutes les mutations utilisent des adaptateurs simulés.
- Diff du code, tests et recettes : **19 fichiers, 390 insertions et 182 suppressions**, distinct des modifications locales préexistantes. Rapport, patch, manifeste, états Git et captures sont des livrables documentaires supplémentaires.
- [État Git initial](acteurs-etat-initial.txt) et [état Git final](acteurs-etat-final.txt). FEVOCO conserve ses trois entrées locales préexistantes, sans modification par cette mission. La provenance exacte des modifications non commitées antérieures ne peut pas être attribuée par Git.

Les statuts du lot sont donc **préparé**, **développé** et **vérifié localement** dans les limites indiquées. Il n'est ni **publié**, ni **éprouvé en usage réel**.
