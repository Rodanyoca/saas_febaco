# Module Structure territoriale

## Modèle métier

La hiérarchie implémentée est :

`Ligue → Entente → Club → Équipe`

Une ligue est rattachée à une province; une entente à une ligue; un club à une
entente; une équipe à un club. Les relations indirectes se résolvent par
remontée de ces clés. Le champ historique `id_ligue_historique` d’un club ne
remplace pas l’entente comme parent courant.

Les identifiants FEBACO servent de clés stables. Les correspondances COC sont
facultatives et ne remplacent pas ces clés. Les statuts d’écriture sont
`ACTIF` et `INACTIF`.

## Écrans et API

| Entité | Liste | Détail | API |
|---|---|---|---|
| Ligue | `/dashboard/ligues` | `/dashboard/ligues/[id]` | `/api/ligues`, `/api/ligues/[id]` |
| Entente | `/dashboard/ententes` | `/dashboard/ententes/[id]` | `/api/ententes`, `/api/ententes/[id]` |
| Club | `/dashboard/clubs` | `/dashboard/clubs/[id]` | `/api/clubs`, `/api/clubs/[id]` |
| Équipe | `/dashboard/equipes` | `/dashboard/equipes/[id]` | `/api/equipes`, `/api/equipes/[id]` |

La lecture est soumise au périmètre sportif; les créations et modifications sont
réservées au profil fédéral par les gardes de route et les handlers. Il n’y a
pas de suppression générale dans les routes de ce bloc.

## Validation observée

Champs requis par le service :

| Entité | Champs requis |
|---|---|
| Ligue | `nom_ligue`, `id_province`, `statut` |
| Entente | `nom_entente`, `id_ligue`, `statut` |
| Club | `nom_club`, `id_entente`, `id_categorie_club`, `statut` |
| Équipe | `nom_equipe`, `id_club`, `id_categorie_age`, `id_sexe`, `statut` |

Les parents doivent exister. Les catégories, sexes, province et autres
référentiels configurés sont validés lorsqu’ils sont fournis. `id_ville` est
facultatif dans le service. Une entente qui possède déjà des clubs ne peut pas
changer de ligue. Les dates de création/reconnaissance sont cohérentes si les
deux sont présentes.

Le service accepte des champs d’écriture limités et dépend des en-têtes réels
de la feuille; il conserve les colonnes non modifiées et refuse un champ non
vide si sa colonne manque.

## Identifiants générés

- Ligue : séquence numérique globale, complétée à deux chiffres.
- Entente : identifiant de ligue suivi d’une séquence locale à deux chiffres.
- Club : séquence numérique globale.
- Équipe : identifiant du club suivi d’une séquence locale à deux chiffres;
  limite de 99 équipes par club.

Ces règles proviennent de [`lib/territorial.ts`](../../lib/territorial.ts).
Confirmer avec le métier avant toute modification des formats ou migration
d’identifiants.

## Données historiques et points d’attention

Le service autorise des alias de lecture pour certains anciens en-têtes et
libellés; ne pas en conclure que les nouvelles écritures doivent reproduire ces
alias.

Le mapping historique et le service actuel ne sont pas parfaitement alignés :
les champs de ligue acceptés par le service incluent notamment
`année_creation` et `date_affiliation_ligue`, alors que les anciens textes
décrivent `date_creation` et `date_reconnaissance`. De même, le service de
mutation d’équipe ne prend pas `id_discipline`, bien que d’autres surfaces le
lisent. Ces écarts sont suivis dans
[Écarts et décisions à confirmer](../ecarts-et-decisions.md).
