# Module Équipes nationales

## Modèle

Le service distingue l’identité d’une équipe nationale, son activation par
saison, ses campagnes et ses relations opérationnelles :

`Équipe nationale → activation saisonnière → campagne → sélections / staff / engagements`

L’équipe permanente est définie par discipline, catégorie d’âge et sexe; le
service refuse un doublon de ce triplet. Une activation est unique par équipe
nationale et saison. Les campagnes appartiennent à une activation et ont des
dates cohérentes.

Les identifiants sont générés avec des préfixes distincts (`BKB-EN`,
`BKB-ENS`, `BKB-CEN`, `BKB-SEL`, `BKB-ASN`, `BKB-EEN`) et une séquence
contextuelle. Vérifier `lib/national-teams-domain.ts` avant toute migration
d’identifiants.

## Opérations

Le service expose la lecture d’un tableau de bord et des commandes de création
d’équipe, activation, campagne, sélection, affectation de staff et engagement
national. Les transitions de statut des campagnes sont contrôlées. Une campagne
terminée ou annulée ne reçoit pas de nouvelles sélections ou de nouvel
engagement selon les gardes observées.

Une sélection exige une campagne admissible, un athlète, un poste et une
affiliation référencée appartenant à cet athlète. Le service vérifie
l’existence de la relation, mais cette vérification seule ne prouve pas que
l’affiliation était active à la date de sélection.

Un engagement relie la campagne à une épreuve de compétition. Les données de
compétitions, acteurs et affiliations servent à résoudre les libellés et les
options.

## Interfaces et API

- Écrans : `/dashboard/equipe-nationale`, ses fiches, campagnes, sélections,
  compétitions et résultats.
- API principale : `/api/equipes-nationales`, `/api/equipe-nationale`,
  `/api/equipe-nationale-selections`, `/api/equipe-nationale-competitions` et
  `/api/equipe-nationale-resultats`.
- Les routes de lecture/mutation relèvent du bloc sportif; les mutations sont
  fédérales.

## Limite importante : résultats

Le modèle d’équipe nationale n’a pas de source de résultats dédiée mise en
place dans `lib/equipe-nationale-data.ts` : ses fonctions de résultats
retournent actuellement une liste vide. Le tableau de bord du nouveau service
peut toutefois enrichir des résultats à partir des matchs et résultats du bloc
Compétitions. Ne pas décrire les deux parcours comme une seule source
persistante ni garantir qu’un résultat national est enregistré.

Les classeurs réels et l’exhaustivité des référentiels ne sont pas vérifiés par
ce guide.
