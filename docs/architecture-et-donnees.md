# Architecture et données

## Périmètre observé

FEBACO est une application Next.js 16 avec App Router, React et TypeScript.
Les écrans sont dans `app/dashboard/`, les routes HTTP dans `app/api/`, les
composants partagés dans `components/` et les services métier dans `lib/`.
`proxy.ts` applique une première barrière de session et d’autorisation; les
routes API protégées répètent les contrôles côté serveur.

Le dépôt contient les domaines Structure, Acteurs, Affiliations, Licences,
Compétitions, Équipes nationales, Activités et Documents, ainsi que les vues
Dashboard et Paramètres. Les chemins d’écran et les actions disponibles sont
décrits dans les guides de chaque domaine.

## Sources de données

Google Sheets est la source de données métier. Les blocs logiques et leurs
variables de classeur sont :

| Bloc logique | Variable |
|---|---|
| Structure territoriale | `GOOGLE_SHEETS_STRUCTURE_ID` |
| Référentiels | `GOOGLE_SHEETS_REFERENTIEL_ID` |
| Utilisateurs et droits | `GOOGLE_SHEETS_USERS_ID` |
| Acteurs | `GOOGLE_SHEETS_ACTEURS_ID` |
| Affiliations | `GOOGLE_SHEETS_AFFILIATIONS_ID` |
| Compétitions | `GOOGLE_SHEETS_COMPETITIONS_ID` |
| Licences | `GOOGLE_SHEETS_LICENCES_ID` |
| Activités | `GOOGLE_SHEETS_ACTIVITES_ID` |
| Documents | `GOOGLE_SHEETS_DOCUMENTS_ID` |
| Équipes nationales | `GOOGLE_SHEETS_EQUIPE_NATIONALE_ID` |

Certaines variables ont un identifiant de repli codé dans le service
Google Sheets. Il est préférable de configurer explicitement les classeurs de
l’environnement et de ne pas confondre un repli de développement avec une
validation de la configuration de production.

Google Drive stocke les avatars, les logos de club et les fichiers PDF liés aux
documents. Les relations métier conservent les identifiants Drive et
métadonnées nécessaires, pas le contenu du fichier.

## Relations structurantes

- Structure : `Ligue → Entente → Club → Équipe`. Le parent direct est la
  relation enregistrée; les parents indirects sont résolus par jointure.
- Acteur et affiliation : les affiliations relient les acteurs éligibles à une
  équipe ou à une entité cible. Une affiliation est un événement daté, pas un
  attribut permanent de l’acteur.
- Licence d’athlète : une ligne de licence référence un athlète, une saison et
  une affiliation.
- Licence d’acteur : une ligne concerne un coach, officiel, arbitre ou médecin
  et porte un cycle et une période de validité.
- Compétition : la compétition opérationnelle porte des épreuves; celles-ci
  portent des phases; les phases peuvent avoir des groupes. Les équipes
  engagées sont représentées par des unités de compétition.
- Équipe nationale : identité permanente, activation par saison, campagnes,
  puis sélections, staff et engagements.
- Activité et document : les participations et relations sont des lignes
  séparées de l’entité principale.

Les clés Sheets sont traitées comme des chaînes. Les nouvelles écritures
utilisent des identifiants métier générés par les services; les identifiants
historiques restent généralement lisibles. Ne pas utiliser un libellé comme
clé de relation.

## Référentiels et compatibilité

Les champs référentiels sont enregistrés sous forme d’identifiants; les
libellés sont résolus à la lecture. `lib/google-sheets.ts` normalise les
en-têtes et certains services acceptent explicitement des alias historiques.
Cette tolérance de lecture n’implique pas que toute variante soit autorisée à
l’écriture.

Les colonnes réellement reconnues dépendent de la feuille et du service. Une
valeur non vide visant une colonne absente peut être refusée; l’application ne
doit pas corriger les en-têtes métier automatiquement.

## Accès aux données et mutations

Les lectures des données territoriales passent par le contexte de périmètre
lorsqu’il est disponible. Les services enrichissent les lignes en résolvant les
référentiels et les relations; une référence manquante ne doit pas être
remplacée par une relation inventée.

Les adaptateurs Sheets ciblent les colonnes par en-tête, préservent les valeurs
des colonnes non modifiées et invalident le cache après écriture. Plusieurs
mutations liées dans un même classeur peuvent utiliser un unique
`values.batchUpdate`. Cela ne constitue pas une transaction entre plusieurs
classeurs ni entre Sheets et Drive.

Les écritures métier ne sont pas équivalentes entre services : certaines
commandes relisent la valeur écrite pour la confirmer, d’autres répondent après
l’écriture du lot. En cas d’erreur après une écriture, vérifier l’état avant
de réessayer.

## Couches de code utiles

| Emplacement | Responsabilité |
|---|---|
| `app/dashboard/` | Écrans authentifiés |
| `app/api/` | Contrôles HTTP et adaptation des réponses |
| `lib/` | Règles métier, mappings et intégrations |
| `lib/auth/`, `lib/users/` | Sessions, autorisations, comptes et périmètres |
| `lib/google-sheets.ts` | Lecture/écriture Sheets, cache et mappings |
| `lib/google-drive.ts`, `lib/google-document-file.ts` | Fichiers Drive |
| `tests/` | Tests unitaires et de routes avec dépendances contrôlées |

Les guides [Sécurité et accès](./securite-et-acces.md) et
[Exploitation et qualité](./exploitation-et-qualite.md) complètent ces
frontières.
