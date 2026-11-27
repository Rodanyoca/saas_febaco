# Ajustements des fiches territoriales — 25 novembre 2026

Demande d'affichage appliquée au composant partagé `components/dashboard/territorial-profile-view.tsx` :

- Fiche Ligue : suppression de la ligne supérieure contenant l'identifiant et le badge de statut ; les champs de la carte Informations générales restent présents.
- Fiche Entente : rétablissement du champ ID Entente dans Informations générales ; l'identifiant est affiché tel que reçu, sans transformation.
- Entente : Observations sort de la carte de coordonnées et devient un bloc compact pleine largeur sous les deux cartes, comme sur Ligue.
- Entente : carte renommée « Coordonnées et reconnaissance ».
- Bandeau Entente : nom réel de la ligue parente sans préfixe « Ligue : », selon `components/ententes/ententes-client.tsx` FEVOCO. Le titre « Fiche Entente : … » correspond également à cette référence. Aucun bloc centré supplémentaire n'existe dans le composant actuel ; aucun nouveau bloc n'est ajouté.

Référence FEVOCO locale en lecture seule : SHA `2c437e30b21faf793f018b1084b1eaf644e9341f`. Les champs ID Entente et le titre de coordonnées proviennent de `components/ententes/entente-detail.tsx`. La position séparée d'Observations est la variante demandée par le porteur.

Aucun changement d'API, de droits, d'identifiants enregistrés ou de données Google. Le script `scripts/verify-entente-navigation-ui.cjs` a été adapté aux nouveaux libellés et à l'affichage de l'ID. Les autres modifications locales sont conservées. Aucun commit, push ou déploiement.

Vérifié localement : `npm.cmd run typecheck` réussi ; `node scripts/verify-entente-navigation-ui.cjs` : neuf scénarios réussis sans erreur JavaScript, dont la fiche Entente sur ordinateur et mobile avec API simulée. Les captures sont actualisées dans `entente-navigation-preuves`. Aucune session réelle ni mutation Google n'a été testée. Aucun nouveau build global pour cet ajustement d'affichage ; la limite du build du lot dashboard précédent reste applicable.
