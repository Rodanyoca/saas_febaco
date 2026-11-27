# Module Compétitions

## Navigation

La liste est `/dashboard/competitions`; une fiche est
`/dashboard/competitions/[id]`. Le code courant expose neuf onglets dans la
fiche, conservés dans le paramètre `?tab=` :

`Général`, `Épreuves`, `Phases`, `Équipes engagées`, `Intervenants`, `Matchs`,
`Résultats`, `Classement`, `Distinctions`.

Les anciens cahiers des charges parlent de sept ou huit onglets; ils ne
représentent pas l’interface courante.

## Compétition et épreuves

Une compétition opérationnelle est stockée directement dans
`COMPETITIONS`. Le numéro d’édition est facultatif; il n’existe pas d’entité
parente permanente dans le service courant.

La création exige nom, type, discipline, saison, dates, pays et statut. La
période doit être valide et la fin ne précède pas le début. Les statuts
acceptés par le service sont `PLANIFIEE`, `EN_COURS`, `TERMINEE`, `ANNULEE`.
L’identifiant est généré sous la forme `BKB-COMP-AAAA-NNN`.

Une épreuve décrit un tableau par discipline, catégorie d’âge et sexe. Ces
références sont vérifiées. Une équipe engagée doit être reliée à un club et
correspondre à la catégorie et au sexe de l’épreuve; sa discipline est
comparée lorsqu’elle est renseignée.

## Engagements d’équipes

Une équipe ne peut être engagée qu’une fois dans une compétition, sauf après
la suppression logique prévue par le service. L’engagement crée trois lignes
cohérentes : participation administrative, unité de compétition et affectation
initiale à une phase. Elles sont envoyées dans un seul lot Sheets.

Le mode de phase décide si un groupe est requis. Seules les phases actives de
l’épreuve concernée peuvent recevoir l’affectation. Les mutations d’un
engagement peuvent être refusées si elles invalident des matchs, participants
ou qualifications; une suppression liée est également protégée.

## Phases, groupes et affectations

Le type de phase exprime sa signification sportive; le mode gouverne le
fonctionnement :

| Mode | Identifiant | Groupe dans le code courant |
|---|---|---|
| Groupes | `MPH001` | Obligatoire pour les affectations et matchs |
| Élimination directe | `MPH002` | Interdit |
| Autre | `MPH099` | Interdit |

Le groupe n’est donc pas facultatif en mode `MPH099`, contrairement à certains
textes archivés.

`COMPETITIONS_PHASES_UNITES` est la destination canonique des affectations.
Les anciennes lignes de `COMPETITIONS_GROUPES_UNITES` sont encore fusionnées
pour la lecture et la compatibilité; les nouvelles affectations sont écrites
dans la feuille canonique.

Une qualification est une affectation explicite d’une unité vers une phase
ultérieure de la même épreuve. Elle n’est pas déduite automatiquement d’un
classement. Si un match source est fourni, l’unité doit être son vainqueur
enregistré. Une même unité ne peut être affectée deux fois activement à une
phase de destination.

## Matchs, résultats et classements

Un match associe deux unités distinctes actives de la phase, et du même groupe
si la phase est en mode groupes. Les doublons de confrontation au sein de la
phase ou du groupe sont refusés.

Pour un résultat joué (`STR001`), les scores des périodes sont des entiers
positifs ou nuls; le total et le vainqueur sont calculés, et une égalité est
refusée. Un seul résultat peut exister par match. Les autres statuts viennent
du référentiel; les totaux et vainqueurs ne sont calculés que pour le statut
joué.

Le classement est recalculé seulement pour les phases en mode groupes :
victoire = 2 points, défaite = 1 point, puis départage par différence, points
marqués et identifiant d’unité. Le mode de forfait `FORFAIT_30_0` attribue
30–0 au vainqueur choisi et une contribution totale de −1 point de classement
au perdant. Le marqueur technique est conservé dans les observations.

Les écritures du résultat et des lignes de classement sont regroupées dans le
même `values.batchUpdate` du classeur Compétitions.

## Intervenants et distinctions

Les participants personnes physiques sont inscrits dans
`COMPETITIONS_INTERVENANTS`, séparément des équipes. L’identité est résolue par
type d’acteur et identifiant; la validité de licence est calculée à la lecture
et informative, pas bloquante.

Les distinctions sont dans `COMPETITIONS_DISTINCTIONS`. Le type de cible
distingue les personnes et les unités; les relations phase/match sont validées
dans le périmètre de l’épreuve. Certaines contraintes supplémentaires
dépendent du référentiel de distinction.

## Routes API principales

- `/api/competitions` et `/api/competitions/[id]`
- `/api/competitions/[id]/epreuves`
- `/api/competitions/[id]/participants` et `/participants/[participationId]`
- `/api/competitions/[id]/people`
- `/api/competitions/[id]/structure`
- `/api/competitions/[id]/play`
- `/api/competitions/[id]/distinctions`
- Lectures transversales historiques : `/api/competitions-resultats`,
  `/api/competitions-classement`, `/api/competitions-participants` et
  `/api/competitions-unites`

La politique d’accès impose une session et le droit sportif; les mutations
sont fédérales. Aucune clôture métier ne doit être annoncée sans réintroduction
explicite dans le code.
