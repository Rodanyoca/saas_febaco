# Harmonisation territoriale — écarts initiaux et bilan du lot

24 novembre 2026. Cible FEBACO `main`, SHA `47f8f00e74e4401cc1e41a275d87dbdf76f46966` + changements locaux préexistants (connexion, acteurs, compétitions, documentation, lockfile notamment). FEVOCO en lecture seule : `feature/competitions-fevoco`, SHA `2c437e30b21faf793f018b1084b1eaf644e9341f`, panneau transferts modifié et deux fichiers non suivis préexistants. Aucun de ces changements n'appartient au présent lot. Aucun AGENTS.md applicable trouvé dans FEBACO/parents lors de la reprise ; instructions FEVOCO lues comme contexte de référence, sans importer ses règles volleyball.

## Sources et autorité

FEBACO : README, `docs/README.md`, architecture, sécurité, écarts, module territorial, archives CONTEXT et mappings, services et tests cités ci-dessous. FEVOCO : README/CONTEXT/AGENTS, cahier territorial, rapports responsables et formulaire du 9 novembre, performances territoriales du 16 novembre, CPU du 23 novembre. Les rapports FEVOCO documentent 33 tests territoriaux au 16 novembre et 45 pour les responsables au 9 novembre ; ce ne sont pas des exécutions de cette mission ni des preuves de production actuelle.

Règles retenues par les instructions : Ligue → Entente → Club, équipes FEBACO conservées sous club ; identifiants stables et chaînes avec zéros initiaux ; aucun nouveau niveau ni suppression ; relations par clés, droits FEBACO et aucune écriture Google pendant les validations. Comportements du code : entente avec clubs protégée contre changement de ligue ; années/dates facultatives ; options/scopes contrôlés par gardes. Contradiction : archives et mappings ligue ne décrivent pas tous les mêmes en-têtes ; préserver les champs actuels et vérifier leur mapping effectif. Les schémas Google et les responsables FEBACO ne sont pas vérifiés à distance.

## Matrice avant modification

Classes : **1** visuel/ergonomie ; **2** fonctionnel ; **3** contrat/mapping ; **4** variante FEBACO légitime ; **5** décision nécessaire ; **6** hors périmètre.

| Parcours / capacité | FEVOCO | FEBACO avant lot | Preuve et fichiers | Écart | Adaptation retenue | Variante conservée | Validation prévue |
|---|---|---|---|---|---|---|---|
| Liste ligues | Titre descriptif, ID/nom/province/statut, cartes avec province | Colonne sigle en plus, description générique, cartes pauvres | `components/ligues/ligues-client.tsx` FEVOCO ; `components/dashboard/territorial-manager.tsx` FEBACO | 1 | Aligner titre/colonnes/cartes utiles, garder recherche/filtres | Préfixe routes `/dashboard` | Navigateur desktop/mobile |
| Fiche ligue | Informations + responsables + sous-structures par IDs | Trois API globales, rapprochement par noms, erreurs silencieuses | FEVOCO `ligue-detail.tsx`, `territorial-hierarchy.ts` ; FEBACO `app/dashboard/ligues/[id]/page.tsx` | 2/3 | Lecture ciblée, relation stricte, erreurs explicites, carte responsables | Ville calculée depuis ententes, équipes via clubs | Collisions de libellés, plusieurs enfants, erreurs |
| Création/modification ligue | Sheet latéral, champs identité, ID immuable, contacts en édition | Sheet existant, alias année de création problématique | FEVOCO `ligue-form-dialog.tsx` ; FEBACO manager + `lib/territorial.ts`, `lib/google-sheets.ts` | 1/3 | Conserver champ réel, réparer mapping normalisé, verrou/enregistrement confirmé | PUT, formats et génération FEBACO | Adaptateur isolé, valeurs omises/année/zéros |
| Liste/fiche entente | Ligue, coordonnées, clubs reliés | Liste sigle, fiche déjà ciblée, calculs d'effectifs répétés | FEVOCO `ententes-client.tsx`, `entente-detail.tsx` ; FEBACO page et route `[id]` | 1/2 | Présentation cohérente, liens parent/enfant et compteurs indexés | Équipes liées conservées | Plusieurs clubs, parent absent, inactive |
| Création/modification entente | Parent direct, panneau, erreurs | Parent select non recherchable ; HTTP parent non contrôlé ; garde de parent côté serveur | manager, `lib/territorial.ts` | 1/3 | Vérifier options/chargement, recherche de parent, conserver protections | ID composé et changement protégé | Validation service et options indisponibles |
| Liste/fiche club | Logo, nom, version, parents ; acteurs à l'ouverture | Version absente liste ; fiche lit toutes familles en amont et masque les erreurs | FEVOCO `clubs-client.tsx`, `club-detail.tsx`, `club-actors.ts` ; FEBACO page club | 1/2 | Version liste et cartes, charger club ciblé, conserver équipes et affiliations existantes ; retirer populations inutiles | Athlètes via équipe, formulaires équipe conservés | Aucune population complète inutile, relations/erreurs |
| Création/modification club | Sheet, catégories/versions, parent | Sheet déjà présent, logo séparé après écriture | manager, `lib/territorial-client.ts` | 1/3 | Aligner panneau, verrou double soumission, reprise distincte après succès métier/échec lecture ou média | Champs FEBACO dont niveau/COC | Pas de seconde création après erreur post-écriture |
| Responsables/contacts | Ligue : `PERSONNES_CONTACT_ENTITES` + TYPES_ACTEURS + famille acteur, plusieurs personnes | Président/secrétaire dénormalisés dans liste ligues, aucune source de désignations attestée | FEVOCO `ligue-responsables-model.ts`, rapports 9/11 ; FEBACO API ligues | 3/5 | Lecteur relationnel borné à structure autorisée et carte, indisponibilité explicite si source non conforme ; pas d'écriture de désignation sans contrat attesté | Ne pas dupliquer les personnes ; clé type+ID | Types identiques/IDs identiques, coordonnées manquantes, erreurs |
| Parents/enfants | Jointures réelles | Noms/sigles historiques parfois prioritaires ; filtre clubs ligue utilise id_ligue direct | API listes et fiches FEBACO | 3 | Parents résolus depuis IDs de hiérarchie, filtre ligue depuis entente | id_ligue_historique reste historique | Parent manquant, homonymes, ID `01` ≠ `1` |
| Équipes/affiliations | Club terminal FEVOCO | Équipes et affiliations constituent le modèle FEBACO | `lib/affiliations.ts`, page club, route équipes | 4 | Conserver ; ne pas importer les liens directs FEVOCO | Basketball | Tests équipes/affiliations/licences |
| Permissions | AUT-SPT, modèle sans scope utilisateur territorial analogue | Garde central, lecture périmètre, mutations fédérales | `lib/auth/guard.ts`, `territorial-scope.ts` | 4 | Gardes inchangées, nouvelles lectures protégées et contact après cible autorisée | Périmètres FEBACO | Sans session, lecture limitée, refus écriture/direct |
| Erreurs/vides | Avis séparés, relations partiellement indisponibles | Plusieurs catch→[], vide mobile ambigu | pages, manager, DataTable | 2 | Erreurs visibles/reprise et états vides distincts | Pas de données inventées | Erreur 503, liste vide, aucun résultat |
| Coût | Index, filtre mémorisé, acteurs différés | Table refiltrée à chaque pagination ; club charge toutes familles | FEVOCO rapports CPU ; FEBACO DataTable et page club | 2 | Filtre mémorisé/borne page, index de comptage et lectures ciblées ; pas de cache global | Fraîcheur sécurité conservée | Budgets de demandes logiques, équivalence sur fixtures |
| Public/compétitions | Hors pages territoriales | Consommateurs IDs existants | mappings, scopes et services compétition | 6 | Aucun changement consommateur non nécessaire | Toutes références conservées | Identifiants inchangés |

## Tâches ordonnées et sorties

1. Capturer les tests avant modification (fait : 3 échecs existants `ligue-athlete-indicator`, assertion catégorie de `ligue-detail-ville`, `team-name-refresh` ; sorties observées avant sources modifiées).
2. Rendre les lectures de fiches ciblées et leurs jointures strictes ; contacts derrière la cible autorisée, sans masquer une erreur en vide. Sortie : modèles testés sur fixtures, zéro lecture acteur avant sélection des désignations.
3. Aligner les listes/formulaires sans changer les identifiants ; corriger normalisation de clé d'écriture et reprise post-écriture. Sortie : valeurs persistées par adaptateur, verrou et erreurs réessayables.
4. Harmoniser fiches/cartes/liens et conserver équipes/affiliations ; table partagée bornée et mémorisée, API rétrocompatible. Sortie : recherche/filtres/pagination et sous-structures correctes.
5. Tests ciblés puis types/lint/build successifs et navigateur isolé ; recette login existante, sans connexion réelle. Ajouter bilan réel, limites et retour arrière du seul lot.

## Limites avant exécution

L'édition des désignations FEVOCO dépend d'une feuille, de types/colonnes et d'un batch ligue+contacts qui ne sont pas attestés FEBACO. Ne pas étendre les écritures FEBACO à ce contrat par supposition. Le lecteur peut signaler son indisponibilité ; la correspondance proposée doit rester documentée. Aucune migration, correction d'identifiant, réécriture d'affiliation ou donnée fictive autorisée. La vérification des seuls en-têtes effectuée en fin de lot est consignée dans le bilan ci-dessous.

## Bilan final : implémenté

- Listes Ligues/Ententes/Clubs : descriptions propres aux parcours, colonnes et actions proches de FEVOCO, colonne Version du club, parents dans les cartes mobiles. Tri alphabétique naturel conservé avec Collator partagé ; recherches/filtres combinés et pagination restent locaux. La consultation ligue/entente s'ouvre dans le parcours de liste sans démonter le tableau, donc le retour conserve ses critères et sa page. Les URL de fiches restent utilisables directement.
- Fiches Ligue et Entente : composant commun `territorial-profile-view.tsx`, disposition informations/contacts, statut, liens et tableaux de sous-structures. Les villes de ligue sont dérivées des ententes, les équipes FEBACO restent visibles comme descendants des clubs. Les lectures ne rapprochent plus les parents par libellé ; un parent absent est nommé introuvable. Les compteurs portent sur les données du périmètre autorisé.
- Lecture dédiée : GET `/api/ligues/[id]`, GET `/api/clubs/[id]` et GET Entente harmonisé via `_territorial-read.ts` et `lib/territorial-profile.ts`. Les alias de réponse `ligue`, `entente`, `club` restent présents, avec `entity`, relations, contacts et `canEdit`. La cible doit être dans les lignes filtrées par le contexte de sécurité avant toute lecture de contacts. Identifiants dupliqués : refus explicite plutôt qu'un choix silencieux.
- Fiche Club : abandon des chargements initiaux de toutes les listes Coachs/Médecins/Officiels/Arbitres et de tous les clubs. Lecture de la fiche ciblée, puis routes d'affiliations déjà existantes et pagination d'athlètes déjà existante. Le formulaire d'équipe et son rechargement frais sont conservés. Erreurs de lecture distinctes des listes vides ; pas de faux zéro pour un compteur indisponible.
- Responsables : lecture de `PERSONNES_CONTACT_ENTITES`, filtrée par **type de structure + identifiant** avant la résolution des familles d'acteurs nécessaires ; nom, fonction, téléphone, e-mail, principal et référence manquante. Plusieurs responsables acceptés. La feuille brute est validée sur ses en-têtes, même sans ligne métier, pour ne pas convertir un schéma absent en « aucun responsable ». L'absence/erreur de cette source laisse la structure consultable avec mention d'indisponibilité.
- Formulaires : panneaux existants conservés, ID affiché en lecture seule en édition, recherche locale des options de parent, références chargées et contrôlées à l'ouverture, reprise après erreur des options en gardant la saisie. Les dates territoriales utilisent la saisie numérique `JJ/MM/AAAA`, revalidée côté service et écrite en `YYYY-MM-DD`. Les champs sont verrouillés pendant l'enregistrement ; erreurs associées aux champs ; verrou synchrone contre la double soumission.
- Après écriture confirmée, si la relecture ou le logo échoue, le formulaire passe en reprise de **lecture uniquement**. Il ne relance pas une création. Le message distingue le succès métier de l'échec média/actualisation ; le logo peut être repris en modification. Une réponse d'écriture elle-même perdue reste un résultat à vérifier : aucun protocole distribué d'idempotence territoriale n'est annoncé.
- Contrat année de ligue : le champ UI `année_creation` est transmis à l'adaptateur sous `annee_creation`, conformément à sa normalisation des en-têtes ; le lecteur de liste reconnaît les deux variantes. La valeur ne disparaît plus à cause d'une différence d'accent. Aucun en-tête de classeur n'est modifié.
- Tableau partagé : filtre mémorisé sur données/critères, page effective bornée après variation de volume, état vide différent d'aucun résultat sur ordinateur et mobile, contrôles de pagination nommés et disposition mobile adaptable. Les propriétés préexistantes, dont `allLabel`, sont conservées.

### Variantes et protections conservées

Hiérarchie FEBACO `Ligue → Entente → Club → Équipe`, IDs et zéros initiaux, champs FEBACO et correspondances COC, références basketball et liens d'affiliation via équipe. Générateurs d'identifiants inchangés ; aucune modification d'identifiant existant. L'entente ayant des clubs garde son refus de changement de ligue. Le changement de parent d'une entente sans club conserve son comportement antérieur ; aucune cascade de migration n'est introduite. Une éventuelle évolution de cette règle et des codes composés doit être décidée séparément.

Authentification, sessions, proxy et garde central inchangés ; nouvelles API enveloppées par `protectedRoute`. Les boutons d'écriture du lot nécessitent profil fédéral et ADMIN/superadministration, sans élargir les droits serveur. Les options de parents utilisent les API déjà filtrées. Aucune suppression ajoutée. Compétitions, licences et affiliations ne reçoivent pas de nouvelles mutations et leurs identifiants restent inchangés. Le bloc Compétitions lui-même n'est pas désactivé par ce lot.

## Cartographie finale et coût

| Couche | Fichiers / sources / consommateurs |
|---|---|
| Listes et formulaires | `components/dashboard/territorial-manager.tsx` ; routes `/dashboard/ligues`, `/dashboard/ententes`, `/dashboard/clubs` ; composants UI existants Sheet, Select, Input, DataTable |
| Fiches | wrappers `app/dashboard/{ligues,ententes}/[id]/page.tsx`, nouveau `territorial-profile-view.tsx` ; page Club conservant son formulaire Équipe et ses parcours d'affiliations ; `structure-contacts.tsx` |
| API | listes existantes Ligues/Ententes/Clubs ; trois GET `[id]` ; `_territorial-read.ts` ; POST/PUT et `_territorial-write.ts` conservés |
| Domaine | `lib/territorial.ts` (validation/mutation), `territorial-client.ts` (écriture+confirmation/reprise), `territorial-profile.ts` (jointures/contacts), `data-table-view.ts` (filtre/page) |
| Structure | `GOOGLE_SHEETS_STRUCTURE_ID` : LIGUES, ENTENTES, CLUBS, EQUIPES ; clés `id_ligue`, `id_entente`, `id_club`, `id_equipe` et parents directs |
| Références | `GOOGLE_SHEETS_REFERENTIEL_ID` : PROVINCES, VILLES, CATEGORIES_CLUB, CATEGORIES_AGE, SEXES ; formulaire conserve aussi NIVEAUX_COMPETITIFS_CLUB |
| Contacts | structure : PERSONNES_CONTACT_ENTITES ; références : TYPES_ACTEURS / source_donnees ; acteurs : seules les feuilles de familles requises, jointure par clé propre à chaque famille |
| Consommateurs conservés | équipes, affiliations, licences, dashboard, contrôles de périmètre et compétitions continuent d'utiliser les mêmes identifiants ; aucune communication publique territoriale établie ou modifiée |

Une fiche fait une demande HTTP métier ciblée depuis son client. Son service demande **4 feuilles territoriales fraîches** puis **5 feuilles de références**, une lecture de contacts et, seulement s'il existe des désignations pour cette cible, TYPES_ACTEURS et les familles concernées en batch. Une cible absente/hors périmètre n'entraîne pas de lecture de contacts. Les feuilles territoriales restent téléchargées globalement par l'adaptateur ; c'est la projection, la réponse et les populations d'acteurs évitées qui sont bornées. Aucun index distant ou changement de cache global.

Ces nombres sont des demandes logiques de tables, **pas** une mesure des HTTP Google : regroupement, caches et garde d'accès ont leurs propres coûts. Les tests et recettes utilisent zéro HTTP Google réel ; une vérification séparée de schéma a ensuite effectué deux requêtes Sheets en lecture seule (propriétés de feuilles, puis batch des seuls en-têtes), sans lecture de lignes métier. Aucun CPU processus, temps réseau, volume HTTP de production ou économie Vercel n'a été mesuré. Aucun gain chiffré n'est revendiqué. Les trois chargements d'affiliations du club et la recherche/pagination d'athlètes existantes restent des appels distincts ; ils ne sont pas décrits comme supprimés.

## Bloqué par une feuille absente dans la source locale

L'**édition des désignations** n'est pas implémentée. La vérification minimale effectuée en fin de lot confirme que **PERSONNES_CONTACT_ENTITES est absente du classeur territorial configuré localement**. Cette observation ne prouve pas que la production utilise le même classeur. Pour préparer cette édition sans duplication de coordonnées, correspondance proposée :

- `PERSONNES_CONTACT_ENTITES` dans la source Structure : `id_contact_entite`, `id_type_structure`, `id_entite`, `id_type_acteur`, `id_acteur`, `fonction_contact`, `est_contact_principal`, `statut`, `observation`.
- Types de structure : STR001 ligue, STR002 entente, STR003 club ; la clé composée doit être conservée même si deux structures ont le même ID.
- `TYPES_ACTEURS` : `id_type_acteur`, `source_donnees`, vers ATHLETES/COACHS/OFFICIELS/ARBITRES/MEDECINS/AUTRES et leur clé propre ; identité acteur : `nom_complet`, `telephone`, `email`.

La lecture développée dépend de sept colonnes relationnelles (les deux colonnes de gestion `id_contact_entite` et `observation` ne sont pas nécessaires à sa projection). L'édition future demanderait aussi unicité des désignations, contrôle de révision, validation des personnes et sauvegarde groupée ligue+désignations. Les valeurs historiques président/secrétaire ne sont ni migrées ni recopiées ; elles ne remplacent pas automatiquement la source relationnelle.

**Aucune création de feuille, ajout de colonne ou écriture de test n'a été exécuté.** La création de cette feuille avec les colonnes ci-dessus et la vérification des types d'acteurs seront nécessaires pour raccorder les désignations dans cet environnement. La recette locale ne prétend pas que cette source fonctionne aujourd'hui en production.

## Vérifié localement

- **95 tests distincts réussis** : 94 tests ciblés territoriaux, équipes, logos, sécurité/garde, affiliations/licences et comptes ; puis un test supplémentaire de la vraie adaptation HTTP de fiche avec sources simulées. Ce dernier vérifie 401 sans session, 200 en lecture autorisée, `canEdit=false` pour VIEWER, 404 hors périmètre avant contacts, profil fédéral et 503 sans détail interne. Le garde central et les exports protégés sont testés séparément dans la suite existante.
- Tests principaux : `tests/territorial-profile.test.ts`, `territorial-read-api.test.ts`, `territorial.test.ts`, tests `ligue-*`, `entente-detail-*`, `team-name-refresh`, `club-*`, `tests/auth/{security,guard,account-workflows}.test.ts`, `affiliations.test.ts`, `licences.test.ts`. Les anciennes assertions de fichiers ont été adaptées à la nouvelle délégation ; le relevé initial garde les trois échecs observés avant modifications.
- `npm.cmd run lint` réussi après corrections (cette commande est un alias de `typecheck`, aucun linter distinct configuré). Le premier passage a relevé un type readonly dans une fixture, puis un rétrécissement de type dans une taille de bouton ; ils ont été corrigés, sans les présenter comme préexistants.
- `npm.cmd run build` final réussi : compilation, TypeScript, génération des pages. Aucun changement de dépendance ou configuration.
- `node scripts/verify-territorial-ui.cjs` : **16 scénarios navigateur réussis**, zéro erreur JavaScript. Comparaison des vraies listes FEVOCO/FEBACO à 1440×1000 et 390×844 ; recherche/filtres/pagination locaux, retour conservé, valeurs initiales des trois formulaires, recherche de parent, fermeture clavier, erreur/reprise des options sans perte de saisie, reprise de lecture après écriture confirmée sans nouvelle mutation, vide/erreur/VIEWER et chargement ciblé du club.
- `node scripts/verify-login-ui.cjs` rejoué après le build : **11 scénarios réussis**, zéro erreur ; sources de connexion inchangées par ce lot.
- Diff du lot sans erreur de whitespace ; patch inverse vérifié en mode `--check` uniquement, sans application.

Les recettes territoriales rendent les vrais composants React sur un serveur HTTP local avec API et navigation simulées. La référence FEVOCO utilise la base CSS compilée FEBACO et des alias de couleur primaire pour isoler la comparaison ; le shell, la session et l'infrastructure FEVOCO ne sont pas certifiés. Les captures ne contiennent que des fixtures sans données personnelles réelles. Les tableaux larges des fiches gardent leur défilement horizontal interne ; les listes et les formulaires mobiles n'ont pas de débordement de page détecté.

Le build, les contrôles lourds et les navigateurs ont été exécutés successivement. Les serveurs de recette sont fermés à leur fin. La suite complète de tous les domaines n'a pas été exécutée, conformément au périmètre ciblé.

## Non vérifié et non publié

### Vérification minimale des en-têtes réels

En fin de lot, les accès au classeur configuré localement ont permis de lire uniquement les titres de feuilles puis la ligne 1 de LIGUES, ENTENTES et CLUBS. Le résultat sans identifiant de classeur, secret ou personne est conservé dans [schema-local.json](territoire-preuves/schema-local.json). PERSONNES_CONTACT_ENTITES n'existe pas dans cette source. LIGUES confirme `année_creation` et `date_affiliation_ligue`, ENTENTES confirme `id_ligue` et `id_ville`, CLUBS confirme `id_entente`, `id_ligue_historique`, les références de catégorie/sexe et les colonnes médias. Aucune modification de colonne existante n'est nécessaire pour les corrections du lot. La production n'a pas été comparée à cette configuration locale.

Non vérifiés : session réelle, édition réelle de structure, schémas et données d'acteurs/référentiels, sauvegarde Google/Drive, concurrence entre instances en infrastructure réelle et version de production. Les seuls en-têtes Structure ont été contrôlés comme décrit ci-dessous. La recette navigateur de formulaire n'est pas une mutation Google. Une réponse d'écriture perdue ne bénéficie pas d'un protocole d'idempotence distribué nouveau. L'édition de responsables reste bloquée comme décrit ci-dessus. Aucun commit, push ou déploiement ; FEVOCO reste inchangé.

## Diff exact et retour arrière du seul lot

[Manifeste des 27 fichiers source/tests/recette](territoire-fichiers.txt) · [Patch exact](territoire-lot.patch) · [Statistiques](territoire-diff-stat.txt).

Le patch comporte **736 insertions et 592 suppressions**. Pour le tableau partagé, sa base inclut les trois changements préexistants `allLabel` (propriété, largeur de filtre et libellé Tous) ; leur conservation a été contrôlée. Les autres fichiers du manifeste n'avaient pas de modifications locales signalées à l'entrée de cette mission. Les sources de connexion, acteurs et compétitions ainsi que les autres changements préexistants ne sont pas inclus.

Documents supplémentaires du lot : ce rapport, manifeste/patch/statistiques et `territoire-preuves/` (captures et `results.json`). Le rejouage de la recette connexion réactualise ses preuves locales existantes, sans changer ses sources. Les fichiers temporaires de compilation/assemblage du patch restent sous `.next/cache/`.

Retour arrière proposé, **non exécuté** : vérifier d'abord le patch inverse sur l'état courant avec `git apply --reverse --check --ignore-whitespace docs/reprise-febaco-2026-11-24/territoire-lot.patch`, puis appliquer ce seul patch inverse après décision de retour arrière. Il restaure la base des 27 fichiers en conservant les évolutions préexistantes ; les documents peuvent rester comme trace. Si de nouveaux travaux touchent ces lignes, résoudre les écarts fichier par fichier. Aucun reset/clean, retrait de données ou restauration de classeur.

Captures : [liste ligues ordinateur](territoire-preuves/febaco-ligues-desktop.png), [liste clubs mobile](territoire-preuves/febaco-clubs-mobile.png), [formulaire ligue](territoire-preuves/febaco-ligue-form-desktop.png), [formulaire entente mobile](territoire-preuves/febaco-ententes-form-mobile.png), [fiche club mobile](territoire-preuves/febaco-club-detail-mobile.png), [résultats](territoire-preuves/results.json).
