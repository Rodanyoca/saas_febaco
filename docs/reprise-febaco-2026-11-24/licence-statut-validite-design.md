# Statut enregistré et validité actuelle

Adaptation ciblée de `app/dashboard/athletes/[id]/page.tsx` après le retour du porteur sur l'ambiguïté du badge de statut suivi d'un texte de validité.

- Deux colonnes distinctes : **Statut enregistré**, badge neutre, et **Validité actuelle**, indicateur avec bouclier, texte et couleur.
- Validité connue positive : « Valide », vert. Négative : « Non valide », ambre, avec motif sur une ligne secondaire. Valeur absente : « À vérifier », neutre, sans inventer une invalidité.
- Sur mobile, cartes de licences avec libellés et valeurs alignés ; les deux informations restent séparées et accessibles sans défilement horizontal du tableau.
- Les icônes décoratives sont masquées aux lecteurs d'écran ; les libellés et motifs restent lisibles sans dépendre de la couleur.
- Aucun changement de statut enregistré, de calcul de validité, de service, de droits ou de données. Les évolutions locales précédentes sont conservées.

Le contrôle TypeScript initial est réussi. Les résultats de la recette finale sont consignés après exécution ci-dessous. Captures synthétiques dans `licence-status-design-preuves` ; aucune authentification ou mutation Google réelle.

Recette navigateur tentée sur fixtures : échec par dépassement de 30 secondes lors du chargement de la fiche locale (`page.goto`). La recette visuelle finale n'est donc pas déclarée réussie ; les captures éventuellement partielles ne constituent pas une validation de ce lot. Aucun nouveau build n'a été lancé pour cette adaptation de présentation.

Contrôle final `npm.cmd run typecheck` terminé avec succès (code de sortie 0), après ajout des cartes mobiles et de la présentation des deux états. Les règles métier et les services restent inchangés.
