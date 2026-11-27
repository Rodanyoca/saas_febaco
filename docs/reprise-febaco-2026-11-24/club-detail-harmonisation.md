# Fiche Club — écart et harmonisation

Base FEBACO : `main`, `47f8f00e74e4401cc1e41a275d87dbdf76f46966`, changements locaux préexistants conservés (copies ciblées avant lot sous `.next/cache/club-detail-delivery`). FEVOCO en lecture seule : `2c437e30b21faf793f018b1084b1eaf644e9341f`. README, guide Structure territoriale, modèle des affiliations et composants de référence consultés ; aucun AGENTS applicable dans FEBACO ou ses parents. Les instructions FEVOCO ne changent pas le périmètre FEBACO autorisé.

## Écarts constatés avant modification

| Parcours | Référence FEVOCO | FEBACO avant lot | Adaptation retenue |
|---|---|---|---|
| Bandeau et identité | Fiche Club, logo, nom, ID | Déjà proche, ponctuation différente | Aligner le titre et conserver l'identité réelle |
| Informations générales | ID, Nom, Ligue, pseudo Entente, Ville, Statut, Observation | Nom Entente complet ; observation non raccordée au champ brut `observations` | Mapper explicitement pseudo et observation sans remplacer les clés ni le nom complet |
| Affiliation | Catégorie, Sexe, création, affiliation | Version, sans création | Même libellé Sexe et date de création existante, sans migration de feuille |
| Effectifs | Personnes uniques par famille, affiliation active à la date du jour, quatre KPI | Nombre d'affiliations, staff fusionné, pas de données de contact sur les lignes | Agrégation serveur limitée au club et projection des seules colonnes affichées ; KPI Acteurs rattachés, Athlètes, Encadrement, Acteurs actifs |
| Tables | Athlètes, entraîneurs, médecins, officiels ; licence pour deux premières familles | Athlètes paginés par affiliation et staff fusionné | Tables séparées, tri alphabétique serveur et recherche/pagination locales ; licences selon les résolveurs FEBACO existants |
| Équipes | Absentes, club terminal FEVOCO | Équipes, création et modification existantes | Variante FEBACO conservée ; aucune suppression ni modification métier |
| Responsables | Pas de section correspondante sur cette fiche | Contacts séparés, clé composée structure/ID | Conserver les contacts et leur disponibilité explicite |
| Erreurs | Effectifs indisponibles distincts de zéro | Certaines erreurs laissent un faux état vide | Conserver le cœur de fiche si effectifs/licences indisponibles ; pas de succès fictif |
| Compétitions | Absentes de la fiche de référence | Texte de synchronisation trompeur | Mention Bientôt disponible, aucune lecture des compétitions |

Preuves : `components/clubs/club-detail.tsx`, `components/clubs/clubs-client.tsx`, `lib/club-actors-model.ts` FEVOCO ; `app/dashboard/clubs/[id]/page.tsx`, `app/api/_territorial-read.ts`, `lib/territorial-profile.ts`, `lib/affiliations.ts` FEBACO. Le constat porte sur le code local ; aucune preuve de production ou mutation Google.

## Plan du lot

1. Corriger les alias de lecture Club (pseudo Entente, création, observations) sans changer les identifiants ni les écritures.
2. Charger une fois les affiliations du club via ses équipes réelles, puis les identités nécessaires ; dédupliquer par famille, exclure références orphelines et périodes invalides ; garder le type STR003 pour les officiels. Les autres acteurs n'ont pas de contrat d'affiliation FEBACO raccordé : ne pas inventer de rattachement.
3. Aligner les cartes et les quatre tableaux sur FEVOCO ; préserver équipes, contacts, permissions et accès parent.
4. Tests ciblés de périodes, doublons, collisions de types, erreurs et périmètres ; typage et recette navigateur simulée. Exécution séquentielle, sans écriture Google ni test de charge.

Critères : aucun mélange de clubs ou de types de structure, zéros initiaux préservés, pas de faux zéro en erreur, aucun appel par ligne, filtres locaux sans relecture Google, licences FEBACO inchangées. Aucun gain CPU Vercel revendiqué.

## Résultat implémenté

- Cartes Identité, Informations générales et Affiliation alignées ; pseudo Entente, date de création, libellé Sexe et observations raccordés aux valeurs existantes. La ville conserve son libellé résolu FEBACO, au lieu de copier l'ID de ville affiché par FEVOCO.
- Quatre KPI de référence, fondés sur les personnes uniques par famille ayant une affiliation SAF001 effective au jour de Kinshasa. Une personne liée à deux équipes du même club n'est comptée qu'une fois dans sa famille. Un acteur inactif reste rattaché si son affiliation est effective, mais n'entre pas dans Acteurs actifs.
- Quatre tableaux distincts : athlètes, entraîneurs, médecins et officiels. Nom, sexe, téléphone, e-mail et statut acteur ; licences sur athlètes/entraîneurs, fonction sur officiels. Les champs absents restent explicitement non renseignés.
- La fiche n'appelle plus séparément les trois API d'affiliations ni une API à chaque recherche/page. `GET /api/clubs/[id]` ajoute le contrat `actors` aux champs existants, après résolution autorisée de la cible. Le tri alphabétique est effectué une seule fois côté serveur ; recherche et pagination du composant partagé restent locales. Les gardes, sessions, périmètres et mutations ne sont pas modifiés.
- Chargement par lots : affiliations, puis uniquement familles d'identités candidates et fonctions ; lectures de licences seulement si des athlètes/entraîneurs ont été retenus. Aucune lecture par personne. Les lecteurs Sheets conservent leur filtrage territorial et cache existants ; aucun cache personnel nouveau. Les chiffres de tests représentent des lectures logiques injectées, pas des appels physiques Google mesurés.
- Licences : réutilisation de `currentSeasonLicenceIndex` et `coachLicenceIndex`, avec la configuration de saison existante. Aucune nouvelle règle de renouvellement, modification de numéro à vie ni écriture. Une configuration de saison ou source de licence indisponible produit « Indisponible », sans effacer les effectifs.
- Équipes, création/modification d'équipe, contacts composés type/ID et liens vers les parents réels conservés. Le faux texte de synchronisation des compétitions est remplacé par « Bientôt disponible ».

### Variantes et limites de schéma

FEBACO rattache athlètes, entraîneurs et médecins au club via EQUIPES, contrairement au club terminal FEVOCO. Les officiels utilisent la clé `STR003 + id_entite` ; un même identifiant sur une ligue n'est pas un rattachement au club. Aucun rapprochement par nom.

Contrairement à FEVOCO, aucun contrat `AUTRES_AFFILIATIONS` n'est raccordé dans les services FEBACO. Les KPI précisent donc les familles disponibles et l'encadrement se limite aux entraîneurs, médecins et officiels. Aucun membre fictif ni feuille supposée n'est ajouté. Étendre aux autres acteurs nécessiterait une définition métier et de schéma séparée ; cela ne bloque pas les quatre parcours existants.

Les affiliations sans date de début valide, périodes inversées et identités absentes/ambiguës sont exclues et signalées. Les affiliations futures, terminées, suspendues ou annulées ne sont pas des effectifs courants. Les historiques sont conservés dans leurs parcours existants, aucune ligne n'est supprimée.

Les en-têtes `date_creation`, `observations`, `pseudo_entente`/`sigle_entente` sont utilisés quand disponibles ; aucune vérification des classeurs réels n'a été effectuée pendant ce lot. Aucun besoin de migration Google n'est établi. Un champ manquant reste non renseigné, aucune colonne n'est créée.

## Validation locale

- 37 tests exécutés et réussis : `club-actors`, `territorial-profile`, `territorial-read-api`, `club-detail-location-version`, `auth/guard`, `auth/security`, `coach-licence-index`. Périodes, zéros initiaux, doublons, collision de types, familles, licence de saison, erreur de licence indépendante des effectifs, source vide/indisponible, projection de données, refus hors périmètre, droits et révocations couverts sur fixtures.
- `npm.cmd run typecheck` réussi. `lint` est un alias du typage dans ce dépôt, pas un contrôle ESLint indépendant.
- `npm.cmd run build -- --webpack` : réussi (compilation, contrôle TypeScript Next.js, génération de 50 pages et traces). Exécution seule, avec `NODE_OPTIONS=--max-old-space-size=2048` pour ce processus et `NEXT_FONT_GOOGLE_MOCKED_RESPONSES` vers les polices locales déjà disponibles. Aucun changement de configuration source ; le téléchargement réseau de Google Fonts n'est pas validé. Après ce build, seul le libellé serveur du code `SEX099` a été précisé en « Autre » ; les cinq tests `club-actors` ont été réexécutés et réussis avec assertions SEX099/valeur absente. Aucun second build global pour ce changement de chaîne ; l'artefact du build précédent précède ce dernier ajustement et ne doit pas être publié tel quel.
- `node scripts/verify-club-detail-ui.cjs` : sept scénarios réussis, aucune erreur JavaScript. Page FEBACO réelle et composant ClubDetail FEVOCO réel sur fixtures ; captures à 1440, 768 et 390 px dans [club-detail-preuves](club-detail-preuves/). Recherche et aucun résultat sans appel supplémentaire, absence de mélange d'équipes, droits UI en lecture seule, source partielle, indisponibilité des licences, erreur puis reprise au clavier. Pas de débordement horizontal du document ; défilement interne des tableaux comme dans la référence. Rendu mobile relu.
- `git diff --check` réussi et inverse du patch vérifié à blanc. Le test API a dû compléter ses adaptateurs d'écriture simulés pour les imports des résolveurs de licences ; ces adaptateurs lèvent une erreur si une écriture est tentée.

Non vérifiés : session réelle, mutation d'équipe/club réelle, classeurs Google, production et coûts Vercel. **Développé**, partiellement **vérifié localement**, **non publié**. Aucun commit, push ou déploiement ; FEVOCO inchangé.

## Diff isolé et retour arrière

[Patch exact](club-detail-lot.patch), [fichiers du lot](club-detail-fichiers.txt), [statistiques](club-detail-diff-stat.txt) : comparaison aux copies locales prises avant ce lot, sans englober les évolutions antérieures. Ne pas inverser un diff global contre HEAD, qui inclurait ces évolutions.

Retour arrière du seul lot, s'il est décidé : vérifier `git apply --reverse --check --ignore-whitespace docs/reprise-febaco-2026-11-24/club-detail-lot.patch`, résoudre les éventuelles modifications ultérieures, puis seulement appliquer l'inverse. Aucun retour arrière ni reset exécuté. Conserver rapport et captures comme trace.
