> Édition révalidée le 27 novembre 2026 : sources applicatives, 37 documents de référence et scripts historiques identiques à la base mesurée. Les mesures CPU ci-dessous restent celles du 26 novembre, non relancées ni présentées comme nouvelles. Les 11 groupes de contrôles et les neuf scénarios clients ont été rejoués le 27 ; voir [actualisation](actualisation.md). Aucun correctif applicatif.

# Parcours, dépendances et points de coût

Les chemins ci-dessous sont relatifs au dépôt indiqué. Base : composition locale figée, pas une extraction de production. Les tableaux décrivent des demandes logiques ; le SDK, les caches, les regroupements et les reprises déterminent ensuite les appels externes. Les feuilles sont nommées, leurs identifiants configurés et leurs lignes réelles ne sont pas exportés.

## Chaîne commune FEBACO

`navigation document / RSC → proxy.ts → session/utilisateur actif/version → routePolicy + blocs → page client → fetch API → proxy → protectedRoute → autorisation → loadScopeIndex si territorial → handler → lecteurs/mappers → JSON → état React → affichage`.

- `proxy.ts` contrôle aussi les demandes RSC/prefetch ; `/_next`, les ressources publiques autorisées et pages légales ont des exclusions. Une requête de document, une RSC et un GET métier ne sont pas interchangeables dans les compteurs.
- `lib/auth/session-resolution.ts`, `lib/auth-session.ts` et `lib/users/data.ts` : token, compte courant, activation, version de session. L'annuaire `DirectoryCache` a une fenêtre locale de 10 s depuis le **début** de sa lecture et refuse un résultat devenu trop vieux, sans repli périmé.
- `lib/auth/guard.ts::authorizePath/protectedRoute` : blocs et WRITE ; les écritures territoriales sont refusées. `getSessionUser` réutilise le snapshot d'autorisation du contexte du handler ; ne pas prétendre qu'il relit nécessairement Google à chaque invocation interne.
- `lib/auth/scope-source.ts::loadScopeIndex` : pour un utilisateur territorial, deux batchs — quatre structures et quatre feuilles d'affiliations — puis `buildScopeIndex`. Un fédéral ne construit pas cet index. Les données d'administration ne sont pas chargées ici quand leurs modules sont indisponibles.
- `lib/auth/data-context.ts::scopeReadRows` filtre les lignes **après** lecture/conversion brute, par `AsyncLocalStorage`. Ne jamais mémoriser le résultat fédéral pour le servir à une session territoriale. Les tests de garde locaux établissent 401/403/503 avant lecture métier dans les cas simulés ; pas une authentification réelle.

## Parcours prioritaires

| Action | Interface et requête | Service / sources | Traitement et consommateur |
|---|---|---|---|
| Liste Athlètes | `app/dashboard/athletes/page.tsx` → `GET /api/athletes` | `app/api/athletes/route.ts::GETHandler`, `lib/actors.ts::listActors`, `lib/current-season.ts::loadSeasonSettings` ; ATHLETES A:ZZ, CATEGORIES_AGE A:F, batch SAISON + PARAMETRES_SYSTEME frais, puis ATHLETE_LICENCES A:ZZ si saison configurée | Identités normalisées/triées, âge, index `currentSeasonLicenceIndex`, une réponse identités + licence + saison. Quatre appels logiques / cinq plages dans la fixture ; pas un GET par athlète. La route ne consomme pas `view=table`. |
| Lignes / colonne Licence | Même réponse | `lib/current-season-domain.ts::currentSeasonLicenceIndex`, `lib/athlete-age-category.ts` | Un index par saison, ambiguïtés explicites ; colonne pas enrichie par un second GET client. Le client renormalise sexe/statut et retrie, puis `DataTable` filtre/pagine localement. |
| Détail d'identité | `app/dashboard/athletes/[id]/page.tsx` → `GET /api/athletes?id=…` | `athletesById` filtre les lignes brutes avant `normalizeActor`, puis âge | Deux demandes logiques (identités, catégories), aucune lecture de saison/licence dans ce handler individuel. Lecture brute ATHLETES toujours globale. |
| Affiliations de fiche | Même page → `AffiliationsPanel`, `GET /api/affiliations/athlete?actorId=…` | `lib/affiliations.ts::listAffiliations` : ATHLETE_AFFILIATIONS, STATUTS_AFFILIATION, ATHLETES, puis EQUIPES / CLUBS / ENTENTES / CATEGORIES_AGE | Sept demandes sur deux phases. Index acteurs/parents ; mapper toutes les affiliations, puis filtre actorId et tri. Le panneau publie son état au parent pour le club et la première affiliation. |
| Historique des licences | Effet après disponibilité d'`athlete.id`, `GET /api/athlete-licences?athleteId=…` | `app/api/athlete-licences/route.ts` → `lib/licences.ts::listAthleteLicences` ; dix feuilles | Toutes licences enrichies avant filtre d'athlète ; références, statistiques et synthèses par équipe encore construites. Le handler jette tout sauf `data.licences`. |
| Nouvelle licence | `components/dashboard/athlete-licence-action.tsx` | Options préchargées `GET /api/licences?view=options` : SAISON et STATUT_LICENCE. Après choix de saison : `/api/licences/eligibilite?mode=ATHLETE&id_athlete=…&id_saison=…` | Pas de nouvel appel d'historique à l'ouverture : il est déjà lancé par la fiche. L'admissibilité charge dix feuilles et filtre la personne après des comptages globaux d'affiliations actives. |
| Licence enregistrée en test | POST `/api/licences/renouveler` → `renewAthleteLicences` puis GET historique | Validation, lectures fraîches affiliations/licences, numéro à vie, unique athlète/saison, `upsertRows expected:null`, confirmation fraîche | Écriture mémoire seulement dans cette étude. En application, callback `onSaved` incrémente `licencesRevision` ; la section vide son état puis relit. Aucune écriture d'acteur ou d'affiliation par cette action. |
| Affiliation enregistrée en test | `AffiliationsPanel.submit` → mutation → `load()` | `mutateAffiliation`, fermeture précédente + création groupées, relecture de confirmation | Après retour au panneau, relecture de l'historique ; signature des affiliations dans la fiche peut déclencher une nouvelle lecture des licences. Conserver ces invalidations nécessaires, étudier les doublons exacts séparément. |
| Page Licences | `app/dashboard/licences/page.tsx` → `/api/licences?view=summary` | `athleteLicenceClubSummary` → lecteur complet `listAthleteLicences` | DTO individuels, tri global, `teamSummary` et références génériques construits avant agrégation club/saison ; `clubs.some` par licence pour les non-résolues. Réponse finale agrégée sans noms/numéros individuels. Filtres locaux, un GET initial dans le harnais. |

Les dix feuilles du service licences : ATHLETE_LICENCES (A:H), ATHLETE_AFFILIATIONS (A:G), ATHLETES (A:ZZ), EQUIPES/CLUBS/ENTENTES/LIGUES (A:ZZ), SAISON (A:C), STATUT_LICENCE (A:D), SEXES (A:C). Les demandes référentielles et territoriales sont canoniquement élargies à A:ZZ par le lecteur actuel. À froid et sans reprises, les lectures individuelles simultanées peuvent former cinq groupes de classeurs/blocs ; **ce n'est pas un nombre externe observé en production**. Les frontières A:H/A:ZZ et A:G/A:ZZ produisent des clés distinctes pour licences et affiliations.

## Extensions ciblées

| Bloc | Sources et chemin établi | Consommation utile / réserve |
|---|---|---|
| Dashboard | `app/dashboard/page.tsx` → `/api/dashboard?view=summary` → `loadDashboardSummary` / `buildDashboardSummary` | Cinq batchs, 18 plages sur fixture, pas les blocs gelés ; agrégats à chaque requête. Ne pas réintroduire les anciens DTO complets pour accélérer la perception. |
| Ligues | `/api/ligues` : LIGUES + PROVINCES, ENTENTES en supplément selon périmètre ; détails via `_territorial-read` | Listes et profils sont des consommateurs différents, pas des appels nécessairement dupliqués. |
| Ententes | `/api/ententes` : ENTENTES + LIGUES + VILLES ; profil `loadTerritorialProfile` | Profil : batch territorial frais, références, compteur d'athlètes et contacts conditionnels. Le compteur n'est pas une justification pour charger les licences. |
| Clubs | `/api/clubs` : CLUBS / ENTENTES / LIGUES + catégories/villes/sexes ; `_territorial-read` charge le profil puis `loadClubActors` | La lecture du profil puis des membres est séquentielle parce que le club et ses équipes doivent être établis. Évaluer seulement les références réellement indépendantes. |
| Membres de club | `lib/club-actors.ts::loadClubActors` | Affiliations filtrées sur équipes/club avant choix des familles d'identités ; aucune identité/licence si aucune relation (test actuel). Numéros saisonniers et coachs indexés. Préserver ce filtre déjà acquis. |
| Formulaire identité | `ActorEditor`, `actor-reference-sheets.ts` et `/api/acteurs/referentiels?kind=athletes` | SEXES seulement pour un athlète, préchargement après droit UI, promesse en cours et cache dans l'instance ; ne pas recréer l'ancien chargement de tous les référentiels au clic. |
| Création coordonnée | FEBACO n'en exécute pas : `_actor-write` → `mutateActor` écrit l'identité ; affiliations et licences séparées | FEVOCO `parcours-creation-athlete-complet` a un coordinateur, reçus, compteurs et plusieurs confirmations. Cette variante métier explique des lectures différentes ; ne pas la réimporter. |
| Compétitions / national | `module-availability.ts`, proxy et garde : indisponibilité ; navigation rend les entrées concernées non actives ; dashboard saute leurs sources | Services encore présents pour les historiques et futurs travaux. Ne pas confondre existence du code avec exécution. Aucune preuve de fréquence résiduelle en production ; pas de refonte engagée. |
| Actualités / public | Aucun raccordement de contenu public FEBACO identifié dans les routes actives analysées ; constat antérieur conservé | Une feuille/classeur créé ailleurs ne prouve pas une lecture. Les intégrations COC de site public ne sont pas importées. |

## Optimisations acquises : vérification et statut

| Optimisation | Utilisation réelle locale | Limite / publication |
|---|---|---|
| `Intl.Collator` réutilisé | `lib/athlete-sort.ts` dans `listActors` ; `actorNameCollator` réutilisé au tri client | La liste est néanmoins triée côté serveur puis côté client. Besoin des autres consommateurs à établir avant suppression d'un tri. Publication actuelle inconnue. |
| Filtre individuel avant normalisation | `athletesById` appelé avec `id`, tri seulement si plusieurs correspondances | Préservé, y compris doublons et zéros initiaux ; lecture brute globale. Les services d'historique sont des chemins différents et n'ont pas ce filtre précoce actuellement. |
| `view=table` | Absent du handler Athlètes courant et déjà signalé absent dans la reprise du 24/11 ; recherche dans HEAD cohérente | Ne pas qualifier de régression livrée sans une version historique précise. Futur contrat explicite seulement ; défaut et individuel complets à conserver. |
| Filtre actorId des affiliations | Paramètre transmis jusqu'au service, mais filtre **après** enrichissement dans `listAffiliations` FEBACO | FEVOCO sélectionne avant décodage. Ne pas affirmer l'optimisation présente dans ce chemin FEBACO. |
| Historique licence à la demande | À l'ouverture de la **fiche**, pas au clic sur un onglet ; plus d'onglet ici | Changement volontaire documenté dans l'harmonisation. Absent de la liste Athlètes ; pas de chargement d'historique global dans le navigateur de liste. |
| Licences individuelles | Endpoint ciblé, réponse finale ciblée, contrôle territorial présent | Travail interne encore global, confirmé par mesures ; maintenir contrat et erreurs. |
| État de liste | Recherche/tri/filtres/pagination en état React ; le tableau reste monté mais caché pendant relecture | Pas de stockage explicite inter-page trouvé. Retour réel App Router/Router Cache non certifié par le simple harnais de remontage. |

Les garanties de sécurité sont des invariants de tous les lots, pas des traitements déclarés inutiles. Pour les clés, durées, erreurs et invalidations : [registre des caches](caches.md).
