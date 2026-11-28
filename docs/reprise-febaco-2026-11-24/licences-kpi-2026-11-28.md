# KPI Licences — rapport d'écart préalable

Base FEBACO : `f4fe125383d60af757809ddf93cd10bcb1375e4a`, branche `livraison/febaco-harmonisation-l1-l5-20261127`. Référence FEVOCO : `2c437e30b21faf793f018b1084b1eaf644e9341f`. Les changements locaux login et exclusions de livraison sont préexistants et conservés. FEVOCO contient un panneau de transferts modifié et deux fichiers non suivis ; aucun n'est utilisé pour ces KPI.

Sources lues : documentation Acteurs/affiliations/licences, rapport L3 synthèse, `lib/licences.ts`, API Licences, page FEBACO ; référence `components/licences/athlete-licences-client.tsx` et `lib/athlete-licence-metrics.ts`. Aucun AGENTS applicable trouvé dans les ancêtres FEBACO. Le fichier FEVOCO concerne ses propres modifications, ici interdites.

| KPI référence | Calcul réel FEVOCO | Données / filtres | FEBACO avant | Adaptation / recette |
|---|---|---|---|---|
| Total des licences | Dernière ligne par athlète/saison | Lignes autorisées, saison ; pas les filtres territoriaux du tableau | Aucun KPI ; synthèse dédupliquée | Compter les enregistrements autorisés, sans déduplication par numéro/personne ; vérifier renouvellements et doublons |
| Athlètes masculins | Même sélection, sexe masculin | Idem | Aucun KPI | Libellé « Licences masculines » pour ne pas annoncer des personnes distinctes |
| Athlètes féminins | Même sélection, sexe féminin | Idem | Aucun KPI | « Licences féminines » ; sexe inconnu non affecté aux deux sous-totaux |
| Licences actives | Statut affiché ACTIF/ACTIVE/VALIDE | Idem | Validité effective dans synthèse | Nommer explicitement « Statut actif enregistré » ; STL001, indépendamment des dates |
| Expirées / clôturées | Tout autre statut, même inconnu | Idem | Aucun KPI | « Autres statuts » : complément exact, sans inventer une expiration |

Aucune carte de cycle sportif/administratif, aucune icône dans cette vue FEVOCO. Grille gap-3, deux colonnes tablette, cinq grand écran, cartes p-4, valeurs text-2xl. Ne pas importer les KPI d'une autre vue.

Plan : 1. Ajouter des agrégats par saison dans la lecture L3 existante après contrôle de périmètre, avant déduplication ; conserver la synthèse existante. 2. Cartes globales au-dessus de la synthèse, pilotées par saison uniquement, portée annoncée ; conserver filtres territoriaux/recherche/pagination du tableau. 3. Fixtures couvrant périmètres, statuts, saisons, renouvellements et panne ; typage et build successifs.

Invariants : dix lectures existantes, aucune lecture par carte ni donnée personnelle additionnelle, aucune mutation, aucun changement numéro à vie, sécurité/session/caches inchangés. Les lignes historiques identiques restent des enregistrements comptés, sans correction de données. Saison absente incluse dans « Toutes », référence inconnue conservée par son identifiant si non vide ; références territoriales introuvables comptées seulement si le périmètre autorise réellement la ligne (fédéral). Les cartes ne comptent ni titulaires uniques ni numéros distincts. La synthèse conserve sa propre déduplication athlète/saison et sa validité effective ; leurs écarts sont explicités.

## Inventaire des autres vues — périmètres distincts

La référence comporte aussi `/licences/entourage`, alimentée par `actorLicencePageData` via `actorLicenceOverview`, composant `components/licences/actor-licences-client.tsx`. FEBACO possède déjà les équivalents dans `app/dashboard/licences/entourage/page.tsx`, lus par `/api/actor-licences`. Ces cartes ne doivent pas être ajoutées à la page Athlètes, dont le contrat ne contient ni expiration individuelle ni cycle administratif.

| KPI Entourage réellement présent | Définition FEVOCO | Équivalent FEBACO / décision |
|---|---|---|
| Total | Nombre de lignes après recherche, type, statut effectif, cycle et échéance ; avant pagination | Déjà présent, conservé |
| Valides aujourd'hui | Lignes filtrées dont statut effectif VALIDE | Déjà présent, conservé |
| À venir | Statut effectif A_VENIR | Déjà présent, conservé |
| Expirées | Statut effectif EXPIREE | Déjà présent, conservé |
| Suspendues | Statut effectif SUSPENDUE | Déjà présent, conservé |
| Expiration ≤ 30 j | VALIDE, remainingDays non nul et compris entre 0 et 30 | Déjà présent ; FEBACO utilise `(remainingDays ?? 31) <= 30`, sans borne basse explicite ; différence préexistante non modifiée dans le lot Athlètes |
| Répartition par type | Nombre de lignes filtrées pour chaque type du référentiel | Déjà présent, conservé |
| Échéances 0–30 / 31–60 / 61–90 jours | VALIDE, remainingDays dans chaque intervalle inclusif | Déjà présent, conservé |

Le cycle est un **filtre**, pas une carte de ventilation dans la référence. Pas de nouveau KPI de cycle ajouté. Les KPI Entourage sont filtrés par le formulaire supérieur mais pas par l'affinage interne du DataTable. Leur calcul et leur chargement préexistants ne sont pas refondus ici ; notamment leur premier chargement peut encore afficher des zéros provisoires. La correction et la recette d'états ci-dessous concernent la page Licences athlètes.

## Réalisation

**Implémenté et vérifié localement ; non publié.** Aucun compte, historique ou classeur modifié.

- Contrat additif de `athleteLicenceClubSummary` : `kpiSeasons`, un groupe par identifiant de saison, contenant les cinq compteurs numériques ; aucune identité ni numéro. Les références saison absentes du référentiel sont proposées explicitement au filtre sous leur identifiant, sans inventer de calendrier. Saison vide uniquement incluse dans « Toutes les saisons ».
- Agrégation après `allowed(scope, place)`, dans le passage existant des licences, avant la sélection historique athlète/saison de la synthèse. Les autres services et l'API d'authentification ne changent pas. La synthèse conserve son tri et ses Collators ; aucun historique individuel n'est chargé par ces cartes.
- Cartes au-dessus de la synthèse, même ordre/grille/typographie que FEVOCO, textes adaptés à l'unité FEBACO et sans icône ajoutée. Le filtre Saison existant pilote les cartes ; les trois filtres territoriaux sont réservés au tableau, portée annoncée au-dessus des cartes. Le choix initial « toutes saisons » de FEBACO est conservé, contrairement au choix initial heuristique de FEVOCO par année civile : aucune saison courante métier n'est inventée.
- Un unique fetch de synthèse. Changer saison, recherche, territoire ou pagination ne le relance pas. Les totaux client sont mémorisés par données/saison, indépendants de la page. Le premier chargement réserve cinq placeholders ; un succès vide affiche zéro ; une erreur masque les valeurs par « — » et garde l'alerte/réessai. Une actualisation conserve les données en mémoire mais les masque pendant la revalidation des droits ; aucune donnée potentiellement révoquée n'est maintenue visible.
- Le total des enregistrements peut dépasser le total du tableau en cas de doublons athlète/saison, ou de relations introuvables. La synthèse conserve sa règle historique ; aucune correction/reclassification silencieuse. « Autres statuts » ne prétend pas être une expiration calendaire. Masculin + féminin peut être inférieur au total.

### Fichiers du seul lot KPI

- `lib/licences.ts` : seul corps de la synthèse, agrégation et contrat additif.
- `lib/licence-kpi.ts` : somme locale par saison, sans pagination ou données personnelles.
- `components/dashboard/licence-kpis.tsx` : cinq cartes et aide de périmètre.
- `app/dashboard/licences/page.tsx` : raccordement des cartes et validation du champ additif.
- `tests/licence-kpi.test.ts` : cinq scénarios synthétiques sur le service réel avec adaptateur injecté.
- `scripts/verify-licence-kpis-ui.cjs` : navigateur sur vraie page et vrais composants, données HTTP simulées ; référence FEVOCO compilée en lecture seule vers un dossier temporaire FEBACO.
- Ce rapport, `licences-kpi-build.json`, `licences-kpi-preuves/` : journal des tests, résultats navigateur et captures.

### Contrôles exécutés

- 40 tests réussis : nouveau fichier, `licence-club-summary-work`, `licences`, `auth/guard`, `actor-licences-routes`. Les tests du garde couvrent session absente, révocation, droits, données territoriales et source indisponible ; les nouveaux tests couvrent fédéral/ligue/entente avant agrégation. Aucun essai sur un compte réel.
- `npm run typecheck` : succès. `npm run lint` utilise le typage du dépôt, sans moteur ESLint distinct.
- `npm run build` : succès, résultat horodaté dans `licences-kpi-build.json`. Aucun changement de configuration ou de dépendances.
- `node --check scripts/verify-licence-kpis-ui.cjs` et `git diff --check` : succès.
- Navigateur local 1440 px et 390 px : valeurs, placeholders sans zéro, vrai vide, erreur sans faux zéro, changement de saison/ligue, recherche et page suivante sans nouvelle requête ; aucune erreur JS, aucun débordement horizontal du document. Captures FEBACO et FEVOCO dans `licences-kpi-preuves`. Le tableau existant conserve son défilement interne sur mobile. Relecture : une requête supplémentaire par clic Actualiser, aucune par carte.
- Checklist `vercel:react-best-practices` : hooks inconditionnels, calcul mémorisé, données partagées, clés stables, section nommée et `aria-busy`, pas de nouvelle dépendance.

### Mesures et limites

Fixture de quatre enregistrements, trois clés de saison : **10 lectures logiques**, quatre lignes autorisées traitées pour les KPI, trois groupes. JSON complet : **916 octets**, dont **244 octets additionnels** liés aux agrégats. Zéro appel externe : adaptateur en mémoire. Ces chiffres ne sont ni du volume transféré réseau, ni une mesure CPU, ni une économie Vercel. Le coût ajouté est un compteur par ligne déjà autorisée et une somme client par saison ; pas de tri nouveau pour les KPI, aucune lecture Google supplémentaire demandée. Les dix lectures logiques peuvent être servies ou regroupées par les caches existants ; leurs appels externes réels n'ont pas été mesurés.

Non vérifié : session authentifiée réelle, valeurs des classeurs, production, accès Google effectif, rendu dans la coque complète authentifiée. Le navigateur utilise la vraie page compilée isolément et des réponses simulées. Les cycles administratifs ne sont pas transposés aux athlètes. Aucun choix métier bloquant pour ces cinq cartes ; les écarts Entourage cités restent distincts. Les rapports historiques L3 décrivent l'ancien contrat ; le présent ajout ne les réécrit pas.

Retour arrière : retirer uniquement l'import/raccordement KPI et le champ `kpiSeasons` exigé dans la page, les ajouts du corps `athleteLicenceClubSummary`, puis les nouveaux composant/helper/test/script de ce lot. Ne pas remplacer les fichiers entiers par HEAD : cela préservera les autres travaux locaux. Aucun retour arrière de données nécessaire. Aucun commit, push ou déploiement.

## Correction de disposition demandée après livraison — 28 novembre

Base de cette correction : `36767897484dd0752d1c541f5fcd09a9036f06ab`, même branche. Seul `debug.log` était non suivi avant intervention. La première présentation avait laissé la saison dans la synthèse et ajouté deux paragraphes autour des cartes : cela ne reproduisait pas l'organisation FEVOCO.

Adaptation : sélecteur de saison Radix au-dessus des KPI, largeur `w-full sm:w-48`, actualisation par bouton icône à droite, espacement `space-y-6`. Cartes directement dans la grille `gap-3 sm:grid-cols-2 xl:grid-cols-5`, mêmes `Card`, `CardContent p-4`, libellés text-sm et valeurs text-2xl font-bold que la référence. Les trois filtres territoriaux utilisent les mêmes sélecteurs en ligne flexible ; les libellés « Toutes les ligues », « Toutes les ententes », « Tous les clubs » remplacent les contrôles natifs à labels séparés. L'explication des comptages reste accessible dans « Comprendre les indicateurs », replié sous le tableau, au lieu d'occuper le bandeau des KPI. Les libellés de comptage restent exacts pour FEBACO.

Le `DataTable` FEBACO est conservé : recherche, page précédente/suivante et taille de page. Aucun changement de services, des compteurs, du choix initial toutes saisons, des permissions ou des lectures. Les preuves de cette disposition sont séparées dans `licences-kpi-disposition-preuves`, pour conserver les anciennes captures. Le script de recette vérifie la position de la saison au-dessus des cartes, le passage à la page suivante et à 25 éléments sans nouveau fetch, ainsi que la typographie et le padding comparés aux vrais composants FEVOCO.

Une modification parallèle de `app/login/login-client.tsx` (libellé institutionnel) est apparue pendant les contrôles : origine extérieure à ce lot, conservée telle quelle. Les résultats du build portent sur la composition locale présente pendant l'exécution ; ce fichier n'est pas attribué à cette correction Licences.

Validation de cette correction : typage réussi ; build pnpm 10.28.0 réussi (code 0, résultat horodaté dans `licences-kpi-disposition-preuves/build-result.json`) ; cinq tests métier KPI réussis ; `git diff --check` réussi. Recette navigateur sur réponses simulées, desktop 1440 px et mobile 390 px : sélecteur de saison placé avant les cartes, filtres Radix, recherche, page suivante, taille 25, états chargement/succès/vide/erreur et absence de débordement horizontal du document. Padding/typographie comparés aux vrais composants FEVOCO : 16 px, libellé 14 px, valeur 24 px et graisse 700 dans les deux implémentations. Aucun nouveau fetch lors des sélections locales, de la recherche ou de la pagination. Pas de recette de session réelle ni de mutation Google ; correction locale non publiée.
