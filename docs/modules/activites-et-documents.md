# Activités et Documents

Ces deux blocs sont présents dans le code et dans les routes. Ils n’étaient
pas couverts par les anciens guides métier examinés.

## Activités

Écran : `/dashboard/activites`; routes : `/api/activities` et
`/api/activities/[id]`, avec sous-routes `entities` et `participants`.

Une activité comporte type, organisateur facultatif, nom, titre public,
résumé, dates, lieu, statut et observations. Les statuts du service sont
`PLANIFIE`, `EN_COURS`, `TERMINE`, `REPORTE`, `ANNULE`. La date de début est
requise; la date de fin est facultative et ne peut pas précéder le début.
L’identifiant principal est généré dans la famille `ACT####`.

Les entités associées et les participants sont des relations distinctes :

- entités : identifiant, rôle référentiel, statut de participation et
  observations;
- personnes : type d’acteur, acteur, rôle libre, statut et observations.

Les identifiants de référence doivent exister dans les options chargées. Le
code ne fournit pas d’écran/route général de suppression des activités ou de
leurs relations.

La politique protège ces routes par `AUT-ADM`; les handlers réservent les
mutations au rôle fédéral. Pour les profils territoriaux, la visibilité dépend
des entités et acteurs reliés, pas uniquement du fait que l’activité existe.

## Documents

Écran : `/dashboard/documents`; routes : `/api/documents`,
`/api/documents/[id]`, `/api/documents/[id]/files` et
`/api/documents/[id]/relations`.

Un document comprend type, titre, numéro de référence, dates de document et de
réception, description, statut et observations. Les statuts sont `ACTIF`,
`ARCHIVE` et `BROUILLON`. La réception ne peut pas précéder la date du
document lorsque les deux sont renseignées.

Les fichiers et les relations sont enregistrés dans des feuilles séparées.
Les fichiers téléversés par le service documentaire doivent être des PDF de
5 octets à 25 Mo et commencer par la signature `%PDF-`; ils sont placés dans
Google Drive. Les relations ciblent les types d’entité configurés (structures
et acteurs). Le périmètre territorial d’un document est établi à partir de ses
relations.

Les mutations sont réservées au fédéral via le handler et la politique
`AUT-ADM`. Les liens Drive et l’état de Sheets ne forment pas une transaction
commune : en cas d’erreur, vérifier si le fichier ou la relation existe déjà.

## Couverture de tests

Au moment de la rédaction, aucun fichier de test dédié portant le nom
`activities` ou `documents` n’a été repéré sous `tests/`. Cela ne prouve pas
l’absence de toute couverture indirecte. Les règles présentées ici sont donc
des constats de code, pas des exigences métier déjà validées.
