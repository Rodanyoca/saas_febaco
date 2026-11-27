# Liste des clubs — disposition sans défilement horizontal

Après correction demandée par le porteur, le modèle de référence est le vrai `components/clubs/clubs-client.tsx` FEVOCO : colonnes séparées **ID, Logo, Club, Catégorie, Version, Entente, Ligue, Statut, Actions**, dans cet ordre. Le regroupement initial des colonnes a été annulé. Entente conserve son libellé et affiche le pseudo ; son filtre utilise également le pseudo comme FEVOCO. Voir/Modifier reprennent les actions séparées de la référence ; sur les cartes, Catégorie et Version sont sur deux lignes distinctes.

Largeurs bornées pour tenir dans la zone FEBACO avec sa navigation, noms complets accessibles au survol et textes territoriaux repliables. Sous 1280px, cartes adaptées plutôt qu'un tableau comprimé ; ce seuil demeure une adaptation FEBACO (FEVOCO utilise md). Grille des cartes contrainte pour empêcher les noms longs d'élargir la page. Aucun champ supprimé ou fusionné dans le tableau final.

Sources : `components/dashboard/territorial-manager.tsx`, `components/dashboard/data-table.tsx`. Le nouveau seuil de cartes est optionnel ; les autres tableaux conservent leur seuil par défaut. Recherche, filtres et pagination restent locaux.

Typage réussi. Six contrôles navigateur sur composants réels et API simulée, avec noms/identifiants longs : 1920, 1440, 1280, 1024, 768 et 390px. Aucun débordement horizontal du document ni des tableaux visibles, aucune erreur JavaScript. Réserve de 256px pour la navigation à partir de 768px ; liste isolée sur mobile, sans certification du shell mobile authentifié. CSS compilé localement via PostCSS et fonte Geist locale, sans build global. Résultats et captures sous `clubs-layout-preuves/` ; recette temporaire sous `.next/cache/clubs-layout-check.cjs`.

Aucune donnée réelle, dépendance ou configuration modifiée. Aucun commit, push ou déploiement.
