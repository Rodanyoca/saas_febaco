# Licence depuis la fiche Athlète et synthèse par club

Base FEBACO `main`, SHA `47f8f00e74e4401cc1e41a275d87dbdf76f46966`, évolutions locales précédentes conservées. Référence visuelle FEVOCO locale : SHA `2c437e30b21faf793f018b1084b1eaf644e9341f`, `components/licences/athlete-licences-client.tsx` et métriques associées, en lecture seule. README et modèle Acteurs/affiliations/licences relus ; pas de nouvel AGENTS applicable connu. Copies ciblées avant lot sous `.next/cache/athlete-licence-action-delivery`.

## Décisions confirmées

- Identité, affiliation et licence sont trois actions distinctes.
- Une création/renouvellement de licence nécessite une affiliation active, effective au jour de Kinshasa.
- Une seule ligne de licence par athlète et par saison : le porteur a choisi de **bloquer** une deuxième ligne, même si l'ancienne licence est liée à une affiliation désormais terminée. Aucune réaffectation ni nouvelle période automatique dans la même saison.
- Numéro FEBACO à vie : réutiliser le numéro existant lors d'un renouvellement, ne pas le remplacer. Première attribution officielle explicite.
- Sur la page Licences athlètes, reprendre **uniquement la synthèse territoriale par club** de FEVOCO, sans recopier ses règles de numérotation/calendrier ni ses données.

## Écarts avant modification

| Capacité | Existant FEBACO | Adaptation retenue |
|---|---|---|
| Fiche Athlète | Historique seul, aucune action de licence | Bouton Ajouter / renouveler et panneau lié à l'athlète courant |
| Admissibilité | Existence des relations uniquement ; accepte affiliation terminée, future ou expirée | Filtre des candidats et contrôle frais côté mutation, refus si aucune affiliation active unique |
| Saison déjà licenciée | Le formulaire transforme implicitement une sélection en modification de l'ancienne licence | Bloquer la création, ne pas détourner l'action vers un PUT ni changer le rattachement |
| Numéro | Saisie libre pouvant remplacer un numéro existant | Numéro existant repris et protégé, contrôle serveur et refus d'historique ambigu |
| Résultat | Succès possible sans vérifier la réponse métier attendue | Confirmation explicite et verrou de soumission ; relecture de l'historique après succès |
| Validité | Statut stocké seul | Distinguer statut enregistré et validité effective liée à l'affiliation, sans modifier automatiquement les lignes anciennes |
| Page Licences | KPI globaux, synthèse par équipe et registre d'édition | Tableau Club / Total / Hommes / Femmes / Actives / Non actives ; filtres saison/ligue/entente/club et états vides/erreurs |
| Lectures | Deux lectures initiales lors de la sélection de saison déduite de l'année | Une projection agrégée ; filtres locaux, pas de données personnelles nécessaires sur cette page ; saison choisie explicitement |

## Plan et critères

1. Contrôler affiliation, dates, relations et numéro à vie dans le service ; préserver la contrainte athlète/saison, les historiques et les droits. Tests sur adaptateurs, aucun classeur réel.
2. Ajouter des options de formulaire légères, puis un éditeur pré-rattaché à l'athlète : pas de choix d'un autre acteur, pas de création d'affiliation ou d'identité, pas de saison devinée.
3. Raccorder l'action à l'historique de fiche ; actualiser après confirmation. Les contrats de modification administrative sont conservés, sans détourner Ajouter / renouveler vers une modification.
4. Reprendre la synthèse FEVOCO par club et ses colonnes, conserver les relations territoriales FEBACO réelles et les zéros initiaux.
5. Tests ciblés, typage, recettes navigateur simulées et build séquentiel. Aucune écriture Google réelle, aucun commit/push/déploiement.

## Implémenté

- `components/dashboard/athlete-licence-action.tsx` : panneau immédiatement ouvert, options légères préchargées (SAISON et STATUT_LICENCE seulement), acteur fixé, saison explicitement choisie, affiliation et équipe déduites de l'admissibilité, numéro connu non modifiable. Formulaire natif, labels associés, Entrée, erreurs annoncées, verrou synchrone anti-double soumission et fermeture bloquée pendant l'écriture.
- `app/dashboard/athletes/[id]/page.tsx` : bouton réservé aux droits fédéraux ADMIN déjà établis, relecture de l'historique seul après confirmation ; affichage du statut stocké et de la validité effective séparément.
- Après un changement confirmé des affiliations sur la même fiche, leur signature déclenche aussi la relecture des licences ; aucune relecture supplémentaire sur la première réception des affiliations.
- `lib/licences.ts` : affiliation SAF001 effective aujourd'hui à Kinshasa et unique pour l'athlète ; refus des affiliations terminées/futures/expirées ou ambiguës. Dates calendaires réelles et délivrance entre début d'affiliation et aujourd'hui. Saison existante sans déduction de calendrier. Numéro à vie, zéros préservés, refus d'un remplacement, d'un historique contradictoire ou d'un numéro partagé. Le statut demandé est désormais réellement enregistré.
- Une ligne maximum par athlète/saison, y compris pour une licence inactive liée à une ancienne affiliation ; aucune réaffectation, clôture automatique de licence, modification d'identité ou d'affiliation.
- Créations sérialisées dans le processus, lectures fraîches des affiliations/licences, écriture conditionnelle `expected: null` via l'adaptateur atomique existant, puis relecture fraîche et comparaison des huit champs avant confirmation. Aucun changement de schéma.
- `app/api/licences/route.ts` : projections protégées `view=options` et `view=summary` ; contrat GET historique préservé. Projection agrégée sans noms d'athlètes ni numéros individuels dans la réponse de synthèse.
- `app/dashboard/licences/page.tsx` : seule synthèse territoriale par club, colonnes de référence FEVOCO ; clubs sans licence ou sans équipe conservés à zéro ; filtres locaux saison/ligue/entente/club, recherche, tri et pagination du tableau existant. Pas de chargement supplémentaire en changeant ces filtres. Les KPI, registre individuel et renouvellement collectif sont retirés de cette page conformément au périmètre demandé. L'API et l'ancien composant d'administration restent disponibles dans le code ; aucun nouvel accès d'édition administrative historique n'a été ajouté à la fiche dans ce lot.
- `components/dashboard/licence-editor.tsx` : protection du composant conservé contre la transformation implicite d'une saison déjà licenciée en PUT.

## Limites et garanties

- La file est locale au processus ; Sheets ne fournit pas de contrainte d'unicité transactionnelle athlète/saison. La précondition et la relecture détectent certaines courses, sans garantir une exclusion distribuée entre plusieurs instances ni entre mutation d'affiliation et mutation de licence. Aucun verrou persistant ou changement de stockage n'est introduit.
- Une ancienne licence reste intacte : le statut enregistré peut être ACTIVE alors que sa validité effective est « Affiliation inactive ou introuvable ». Cette validité est dérivée en consultation ; aucun nettoyage des données réelles.
- Les agrégats dédupliquent les lignes historiques par athlète/saison comme auparavant ; aucune réparation des doublons historiques et aucune affirmation d'absence d'anomalie de production. Les lignes dont le club ne peut être résolu ne sont pas attribuées à un club inventé ; le service fournit `unresolved`.
- La synthèse réduit la réponse envoyée au navigateur ; elle réutilise encore les dix lectures logiques du service historique côté serveur. Aucun gain CPU Vercel ou nombre d'appels externes réel revendiqué.
- Aucun classeur à modifier pour ce lot. Aucune mutation Google réelle, session réelle ou publication ne fait partie des validations locales.

## Retour arrière

Utiliser uniquement le patch du lot avec ses fichiers listés, après contrôle des modifications ultérieures. Le patch est calculé par rapport aux copies avant mission, et non au HEAD contenant déjà de nombreux changements locaux. Aucun reset du dépôt. Les données n'ayant pas été migrées, aucun retour arrière de classeur.

## Validation locale

- **Développé, vérifié localement, non publié.** `npm.cmd run typecheck` exécuté avec succès. La commande lint du dépôt est un alias de ce contrôle ; aucun lint ESLint distinct n'est configuré.
- `npx.cmd tsx --test --test-concurrency=1 tests/licences.test.ts tests/licences-interface.test.ts tests/current-season.test.ts tests/affiliation-active-unique.test.ts` : **47 tests réussis**. Les anciennes attentes autorisant une licence sur affiliation terminée ont été remplacées conformément à la règle confirmée, et non ignorées.
- `node scripts/verify-athlete-licence-action-ui.cjs` : **7 scénarios réussis** sur fixtures : création par Entrée, saison déjà licenciée, absence d'affiliation admissible, refus serveur, réponse sans confirmation, synthèse 390/1440 px ; numéro en lecture seule, un seul POST, filtres sans nouvel appel, absence de débordement du document. Captures après stabilisation du panneau, police locale Geist.
- `node scripts/verify-athlete-interfaces-ui.cjs` : **12 scénarios réussis**, aucune erreur navigateur. Le simulateur existant a seulement reçu la nouvelle réponse d'options ; aucun accès réseau Google.
- Build local `npm.cmd run build -- --webpack`, avec réponses locales simulées pour Google Fonts et plafond de heap Node 2 Go : une première exécution réussie ; contrôle final relancé après ajout de l'actualisation suivant une mutation d'affiliation. Le contrôle TypeScript final et la génération des 50 pages sont réussis ; cette dernière exécution a été fortement ralentie par la machine. Résultat de sortie final consigné ci-dessous.
- Référence FEVOCO contrôlée en lecture seule au même SHA ; ses trois modifications/fichiers locaux préexistants sont conservés. Les modifications locales FEBACO antérieures au lot, notamment connexion, territoire, acteurs et affiliation active unique, sont conservées.
- **Non vérifié** : authentification réelle, écriture Sheets réelle, verrouillage distribué, rendu d'une session FEVOCO réelle, publication ou usage réel. Aucune réussite de connexion ni économie Vercel revendiquée.
- **Build final réussi, code de sortie 0**, après compilation, typage, génération des 50 pages et collecte des traces ; aucun changement applicatif après cette exécution.

Captures synthétiques : [blocage mobile](./licence-action-preuves/duplicate-mobile.png), [synthèse mobile](./licence-action-preuves/summary-390.png), [synthèse ordinateur](./licence-action-preuves/summary-1440.png). Le tableau mobile conserve un défilement interne ; le document ne déborde pas horizontalement.

Le patch textuel `licence-action-lot.patch`, sa liste `licence-action-fichiers.txt` et son résumé `licence-action-diff-stat.txt` isolent les sources, tests et documents de ce lot par rapport aux copies avant mission. Les captures binaires et les preuves générées sont conservées dans leurs dossiers de recette, en dehors du patch textuel.
