> Édition révalidée le 27 novembre 2026 : sources applicatives, 37 documents de référence et scripts historiques identiques à la base mesurée. Les mesures CPU ci-dessous restent celles du 26 novembre, non relancées ni présentées comme nouvelles. Les 11 groupes de contrôles et les neuf scénarios clients ont été rejoués le 27 ; voir [actualisation](actualisation.md). Aucun correctif applicatif.

# Recette future et observation authentifiée

## Diagnostic local déjà exécuté / préparation minimale

| Scénario requis | Preuve actuelle | Complément avant livraison d'un correctif |
|---|---|---|
| Liste fédérale | C, handler réel + fixture ; B liste de composants | Naviguer avec session fédérale autorisée dans un environnement comparable |
| Liste territoriale ligue/entente | C, filtre réel et refus de population hors scope | Vérifier accès direct, colonnes, compteurs et API avec comptes existants |
| Détail connu / inconnu | C, deux lectures, identité ciblée / succès vide conforme au contrat | Distinguer 404/hors périmètre côté interface de la simple liste inconnue ; aucun autre dossier visible |
| Aucune licence / applicable / plusieurs historiques | C, variantes et saisons explicites ; B historique et renouvellement de fixture | Un numéro manquant ou en cours n'est pas un statut métier ; saison et numéro à vie cohérents |
| Aucune affiliation / plusieurs historiques | C, variantes et trois périodes ; B panneau et club | Aucun enfant mélangé, parent manquant explicite, conservation des historiques |
| Référence manquante | C, clubs retirés de la fixture | Diagnostic conservé, pas de parent inventé ni de succès vide à la place d'une panne |
| Doublons / égalités / zéros | C, identités/affiliations/licences dupliquées et noms égaux | Conserver ambiguïtés et tri stable ; aucune correction de données pendant recette |
| Refus de droits / source de droits en panne | C, vrais gardes et résolution de session synthétique | Vérifier avec comptes existants, aucune élévation de profil |
| Cache froid / chaud / invalidation | C, vrai adaptateur, SDK simulé et horloge contrôlée | En environnement isolé : seconde instance, écritures externes de fixture, courses et reprises |
| Panne source / service lent | C/B, refus distinct du vide ; délai injecté 1,6 s sans indisponibilité anticipée | Vérifier temps d'attente, retry, erreur source et message adapté ; ne pas réduire les limites |
| Première ouverture / focus / visible | B, neuf scénarios dont deux événements contrôlés | Observation authentifiée de l'ordre réel, pas une fréquence déduite du test |
| Filtre / pagination | B, aucun nouveau GET sur ces actions locales | Égalités, dernière page et bornage après changement de volume |
| Retour liste / réouverture | B sur démontage/remontage explicite ; D pour FEVOCO sélection locale | Refaire avec App Router réel, état retour, cache navigation et garde serveur |
| Ouverture Licence | B, historique déjà monté ; admissibilité au choix saison | Vérifier rôle READ seul, chargement d'options sans succès fictif |
| Relecture après mutation | C mutation mémoire et confirmation ; B POST mock puis GET | Uniquement fixture/adaptateur isolé autorisé ; jamais structure/athlète/licence de test en production |
| Révocation / compte inactif | C signature et résolution réelles sur données synthétiques | Utiliser scénarios de test, ne pas révoquer réellement un compte de production pour mesurer |

## Procédure manuelle courte — session autorisée et conditions comparables

1. Relever UTC, environnement et version servie identifiée par métadonnées autorisées. Si l'une des applications est en développement et l'autre en production, conserver cette distinction et ne pas comparer les durées comme un avant/après. En local, noter compilation à la demande et StrictMode ; ne pas lancer build et navigateur simultanément.
2. Ouvrir DevTools Network, préserver le journal, filtrer `document`, RSC et API séparément. Ne pas vider les caches de production ou provoquer un état froid par neuf relectures. Noter « chaleur inconnue » si elle ne peut être établie passivement.
3. Faire **une consultation normale** de la liste, recherche, page suivante, fiche puis section Licence ; retour et réouverture. Noter séparément disponibilité des lignes, numéro, club et historique. Ne saisir aucun formulaire de mutation réel.
4. Sur une consultation normale autorisée, passer sur un autre onglet puis revenir ; relever `focus`, `visibilitychange`, initiateurs et ordre des fetch. Corréler l'apparition/disparition des données aux réponses et aux nouveaux épisodes de chargement. Ne pas supposer que deux lignes réseau ont deux facturations distinctes.
5. Relever les timings au premier contenu utile, au principal prêt, au secondaire prêt, au dernier changement visuel pertinent. Capturer le cadre/filmstrip sans données personnelles, ou noter seulement les horodatages et états. Les requêtes annulées restent à suivre côté serveur si les logs autorisés le permettent.
6. Vérifier une erreur réelle uniquement en environnement isolé ou en lisant un incident existant. Ne pas provoquer une série de connexions ni réduire les timeouts. Refus et source en panne doivent demeurer distincts d'« aucun résultat ».
7. FEVOCO : inclure la navigation/RSC et les lectures serveur dans la chronologie ; zéro fetch de liste côté client n'est pas zéro requête Google. Vérifier si la promesse de licence est déjà chaude, en cours ou réellement résolue après les identités.

Exporter une table **sanitisée**, pas un HAR brut : `UTC | environnement | deployment/SHA attestés | action | catégorie document/RSC/API/media/statique | route normalisée | méthode | statut | initiateur | début/fin | données principales/secondaires visibles | cache connu/inconnu`. Retirer cookies, Authorization, adresses, IDs de personnes, corps et paramètres métier. Ne pas conserver les captures de contenu réel dans le dépôt.

## Observation passive Vercel — seulement quand l'accès existe

- Lire d'abord le contexte projet/équipe sans liaison automatique. Identifier alias → déploiement → Git SHA, environnement, état, UTC et référence du résultat. `HEAD` et le rapport de publication ancien ne remplacent pas cette correspondance.
- Consulter uniquement une fenêtre bornée de logs existants : routes normalisées, méthodes, statuts et erreurs. Conserver bornes, pagination, rétention et limites d'échantillonnage ; une fenêtre vide ne prouve pas zéro invocation.
- Ne pas exporter corps, cookies ou identifiants personnels. Ne pas lancer de parcours automatisé répété, POST, test de charge, instrumentation ou déploiement pour remplir la fenêtre.
- Aucune nouvelle tentative de la métrique précédemment bloquée par Observability Plus. Si un relevé CPU standard autorisé existe, vérifier route, fenêtre, déploiement et population identiques aux compteurs ; sinon annoncer l'absence de mesure CPU Vercel.

Dans cette mission, l'accès n'a pas été établi : aucune version de production actuelle ni aucun log borné récent collectés. Cela ne bloque pas le plan local et ne justifie ni achat, ni demande de token dans le chat.

## Critères d'amélioration réelle

- **Fluidité** : même contexte et parcours, moins de demandes redondantes et d'épisodes sans données, aucun vide prématuré ; données secondaires honnêtes et erreurs conservées. Réussite du signal cible, pas uniquement changement de texte du loader.
- **Travail serveur** : équivalence/erreurs/droits vérifiés d'abord ; neuf paires alternées sur même base finale, CPU et durée séparés, compteurs de mapper/date/tri et échantillons conservés.
- **Appels Google** : SDK simulé pour protocole froid/chaud/concurrent ; observations réelles seulement si disponibles, sans extrapoler un nombre logique. Une annulation client doit être distinguée d'une annulation fournisseur.
- **Volumes** : JSON non compressé, enveloppe RSC/HTTP et octets transférés séparés ; ne pas perdre les contrats complets des consommateurs.
- **Sécurité** : compte actif/version/périmètre et blocs contrôlés ; 401/403 ou source de droits en panne ne servent jamais d'anciennes données. Ne jamais améliorer une mesure en affaiblissant ce critère.

Les lots futurs doivent refaire leurs validations adaptées au diff, puis typage/lint/build lorsque requis pour leurs changements applicatifs. La présente mission documentaire n'exécute pas de build complet.
