# Acteurs, affiliations et licences

## Acteurs

### Séparation des actions — décision confirmée le 25 novembre 2026

Les trois processus restent indépendants :

- Créer ou modifier un athlète enregistre uniquement son identité pérenne dans `ATHLETES`, bloc `acteurs`. Aucune affiliation ni licence n'est créée, modifiée ou désactivée par cette action.
- Créer ou modifier une affiliation agit sur `ATHLETE_AFFILIATIONS`, sans délivrer de licence ni désactiver une licence existante.
- Créer une licence est une action explicite distincte, liée aux références existantes nécessaires. Le numéro FEBACO reste attribué à vie et les périodes historiques restent conservées.

Cette décision remplace la demande antérieure d'orchestration automatique « affiliation → nouvelle licence → désactivation de la précédente ». L'harmonisation FEVOCO concerne les interfaces et ne doit pas importer son inscription coordonnée.

Comportement actuellement présent dans le code : `handleActorWrite` appelle `mutateActor`, qui écrit dans la seule feuille d'acteur configurée ; `handleAffiliationWrite` appelle `mutateAffiliation`, qui écrit dans la seule feuille d'affiliation configurée. Le formulaire d'identité appelle uniquement l'API acteur. Ces services peuvent lire des référentiels pour valider les données : la séparation porte sur les écritures métier et leurs effets. Aucun changement applicatif ou de données n'a été nécessaire pour respecter cette précision.

Les familles gérées sont Athlètes, Coachs, Officiels, Arbitres, Médecins et
Autres. Les fiches et listes se trouvent sous `/dashboard/<famille>`; les API
principales utilisent `/api/athletes`, `/api/coachs`, `/api/officiels`,
`/api/arbitres`, `/api/medecins` et `/api/autres`.

Les nouveaux champs communs sont normalisés vers le modèle métier
(`id_national`, `id_international`, `nom_complet`, `id_sexe`, dates,
coordonnées, statut et références médias). Le service sait lire certains
en-têtes historiques, par exemple `id_fiba`, `id_fifa`, `id_bwf`,
`date_naissance`, `id_specialite` ou `type_autre_acteur`.

`nom_complet`, `id_sexe` et `statut` sont requis. Les sexes canoniques sont
`SEX001`, `SEX002`, `SEX099`; les statuts sont `ACTIF` et `INACTIF`. Les dates
de naissance futures sont refusées; l’expiration d’un passeport ne peut pas
précéder sa délivrance. Les identifiants sont générés en privilégiant le format
historique déjà présent dans la feuille. Les mises à jour préservent les
champs omis.

Les contrôles complets des doublons et champs spécifiques sont propres à chaque
famille; vérifier `lib/actors.ts` avant d’annoncer une règle commune non
présente dans le service.

## Affiliations

### Affiliation active unique de l'athlète — décision du 25 novembre 2026

Une seule affiliation SAF001 est autorisée par athlète, toutes équipes confondues. La création explicite d'une nouvelle affiliation active clôture les précédentes actives de cet athlète en SAF002, avec fin la veille du nouveau début. Une fin déjà antérieure n'est jamais prolongée. Le nouveau début doit être une date réelle, postérieure au début de l'affiliation à clôturer et au plus tard aujourd'hui (calendrier de Kinshasa). Une nouvelle période ne peut pas chevaucher un historique déjà terminé ; une période incohérente est refusée avant écriture.

Nouvelle ligne et clôtures sont envoyées dans un même lot d'écriture et confirmées par relecture. Les ID, références et données historiques non modifiées sont conservés. Le statut SAF002 doit exister dans le référentiel ; son absence bloque l'opération. Une nouvelle tentative identique retrouve l'enregistrement existant, y compris s'il a été clôturé depuis. Une modification ne permet pas de réactiver une deuxième affiliation.

Cette règle est développée pour le parcours Athlètes uniquement ; elle ne généralise pas automatiquement une exclusivité aux fonctions d'encadrement. Elle ne crée, ne désactive et ne modifie aucune licence ni identité. Les droits existants restent appliqués côté serveur.

Les requêtes locales sont sérialisées et les snapshots vérifiés avant écriture. Ce contrôle ne remplace pas un verrou distribué entre instances ni une transaction conditionnelle Sheets ; les conflits détectés ne sont pas affichés comme des réussites. Voir le [rapport de réalisation](../reprise-febaco-2026-11-24/affiliation-active-unique.md).

Les types d’affiliation disponibles dans le service sont Athlète, Coach,
Médecin et Officiel. Les arbitres et autres acteurs n’ont pas de type
d’affiliation dans ce service.

- Athlète, coach et médecin : rattachement à une équipe.
- Coach : fonction de coach requise, validée parmi les références autorisées
  par le service.
- Officiel : fonction, type d’entité et entité requis.
- Début obligatoire; fin facultative sauf pour le statut d’affiliation
  `SAF002`.
- La date de fin ne peut pas précéder le début.
- Les périodes qui se chevauchent pour le même acteur et la même équipe ou
  entité sont refusées.
- Une répétition exacte d’une création retourne l’affiliation existante au
  lieu d’ajouter une ligne identique.

Les routes partagées sont `/api/affiliations/[kind]` et
`/api/affiliations/[kind]/[id]`; `kind` dépend du type. La lecture peut être
filtrée par acteur, équipe, club, ligue ou entité.

## Licences d’athlètes

L’écran principal est `/dashboard/licences`. Une ligne d’`ATHLETE_LICENCES`
référence l’athlète, une saison, une affiliation réelle, un numéro officiel,
une date de délivrance, un statut et des observations.

- Une licence par athlète et par saison.
- Création individuelle : une affiliation existante et cohérente est
  nécessaire; le numéro est requis.
- Renouvellement d’équipe : validation de toutes les lignes avant écriture
  groupée; le numéro antérieur est réutilisé. Un athlète sans numéro antérieur
  doit passer par la création individuelle.
- `id_licence` est généré côté serveur; le service écrit une nouvelle ligne
  plutôt que de transformer une licence d’une autre saison.
- Les champs administratifs peuvent être modifiés sans changer les relations
  principales.

Point à confirmer : le service vérifie l’existence des références d’affiliation,
d’athlète et d’équipe, mais n’exige pas que le statut ou la période de
l’affiliation soit active au moment de la licence. En outre, le statut fourni
est validé, mais la commande de renouvellement écrit actuellement `STL001`
dans les lignes créées. Voir [Écarts](../ecarts-et-decisions.md).

## Licences d’autres acteurs

`/dashboard/licences/entourage` gère les coachs, officiels, arbitres et
médecins dans `ACTEURS_LICENCES`; les athlètes n’en font pas partie. La
création exige acteur/type reconnus, cycle non permanent, numéro officiel,
date de délivrance et dates de validité cohérentes. Les périodes ne doivent pas
se chevaucher pour le même acteur et type. Le renouvellement est une nouvelle
ligne; l’identifiant est de la forme `BKB-ACL-AAAA-NNNNNN`.

Pour l’affichage, le statut `ACTIVE` devient `À venir`, `Valide` ou `Expirée`
selon les dates; `Suspendue`, `Clôturée` et `Annulée` restent prioritaires.
Les écritures de licences sont fédérales; les lectures suivent le périmètre
territorial prévu.

## Validité des intervenants en compétition

La validité est calculée à la lecture et n’est pas le statut de l’inscription.
Elle ne bloque pas l’ajout d’un intervenant.

- Athlète : recherche d’une licence correspondant à la saison de la
  compétition.
- Coach, officiel, arbitre, médecin : recherche d’une période couvrant la
  compétition.
- Autre acteur : validité non applicable.
- Dates ou saison manquantes, ou statut inconnu : résultat indéterminé selon
  les cas.

Le code traite comme admissibles les statuts `STL001`, `STL002`, `ACTIVE` et
`EXPIREE` lors de ce calcul. Cette liste, en particulier `EXPIREE`, doit être
confirmée métier avant de décrire la validité comme une règle fédérale
définitive.

## Licence depuis la fiche Athlète — décision du 26 novembre 2026

Le parcours Ajouter / renouveler est indépendant de l'identité et des affiliations.
Il nécessite une affiliation active unique, effective au jour de Kinshasa. Une
seule ligne est autorisée par athlète et saison, même si une ancienne affiliation
est terminée : une nouvelle tentative pour cette saison est bloquée. Le numéro
officiel est attribué à vie et repris sans perdre les zéros initiaux.
La consultation distingue statut stocké et validité effective ; elle ne réécrit
pas les anciennes licences. Ces règles concernent le parcours administratif,
sans réactiver les compétitions ni modifier leur ancien calcul de qualification.

Voir le [rapport du lot](../reprise-febaco-2026-11-24/licence-action-fiche-athlete.md)
pour les preuves locales et les limites de concurrence de Sheets.
