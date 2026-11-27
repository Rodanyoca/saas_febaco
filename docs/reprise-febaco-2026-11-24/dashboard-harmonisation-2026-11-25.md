# Tableau de bord FEBACO — écart et harmonisation

## Base et périmètre

25 novembre 2026. FEBACO `main`, SHA `47f8f00e74e4401cc1e41a275d87dbdf76f46966`, avec changements locaux préexistants conservés. Référence FEVOCO en lecture seule : SHA `2c437e30b21faf793f018b1084b1eaf644e9341f`. Aucun AGENTS applicable trouvé dans les parents ou les répertoires ciblés. README, guides d'architecture/acteurs, rapports des lots précédents et sources du dashboard consultés. Le diagnostic temporaire du login, préexistant à ce lot, reste séparé ; aucune réussite de connexion réelle n'est revendiquée.

Référence actuelle : `../fevoco-managment/app/page.tsx`, `components/dashboard/analytics.tsx`, `dashboard-refresh-button.tsx`, `lib/dashboard-directory.ts`, `dashboard-records.ts`, `dashboard-metrics.ts`. Elle fournit une présentation et des calculs développés dans le code local ; aucune preuve de production recherchée ici. Les rapports antérieurs ne priment pas sur les règles métier FEBACO validées.

Copies de début du lot et état Git sous `.next/cache/dashboard-delivery/`. Modification uniquement de FEBACO. Aucun commit, push, déploiement ou écriture Sheets/Drive.

## Matrice d'écart avant implémentation

| Capacité | FEVOCO actuel | FEBACO avant lot | Adaptation retenue / preuve |
|---|---|---|---|
| Synthèse | 8 indicateurs, grille 4 colonnes ; ordre Structures, Acteurs, Compétitions, Licences, Affiliations, Résultats compétition, Équipes nationales, Résultats nationaux | Grille 3 colonnes, ordre différent, Activités/Documents en synthèse mais absence de compteur Équipes nationales | Reprendre les huit intitulés/ordre et la grille ; maintenir les modules indisponibles sans afficher de zéro fictif (`app/page.tsx` référence, `app/dashboard/page.tsx` cible) |
| Organisation | Territorial, Acteurs, Affiliations, Licences, Compétitions, Équipes nationales, Activités récentes, Documents récents | Affiliations et licences combinées ; tableaux Compétitions/nationaux déjà neutralisés | Sections séparées avec les mêmes colonnes ; sections indisponibles explicites pour les modules gelés |
| Modèle territorial | Ligue → Entente → Club | Équipes de club également présentes | Conserver Équipes dans les totaux/lignes FEBACO ; ne pas importer la suppression du niveau équipe |
| Acteurs | Cinq familles dans le dashboard ; actifs et autres statuts | Six familles dont Autres ; actifs/inactifs avec statuts inconnus distincts | Conserver six familles ; intitulé « Autres statuts » selon référence pour la colonne complémentaire, sans déduire une valeur d'identité manquante |
| Licences | Périodes et saisons FEVOCO, moteur propre | Numéro à vie, licences athlètes saisonnières, entourage périodique ; synthèse existante testée | Réutiliser la synthèse FEBACO et ses référentiels, sans changer les règles de délivrance, saison, numéro ou dates |
| Transport | Calcul serveur via lecteurs dédiés | `/api/dashboard` envoie toutes les lignes, dont coordonnées et données stables des personnes, au client pour calculer des agrégats | Ajouter `view=summary`, retourner uniquement des totaux et lignes agrégées ; maintenir le contrat historique pour les consommateurs existants |
| Charge | Lectures spécifiques, index et cache existant ; pas de recalcul complet dans le navigateur | Cinq blocs actifs déjà lus une fois chacun, blocs gelés déjà exclus ; normalisation de fiches complètes | Partager le même chargement par lots ; calcul de synthèse sans enrichir les personnes, sans réactiver les quatre blocs gelés ; aucun nouveau cache persistant |
| Erreur partielle | Certains lecteurs remplacent une erreur par un tableau vide | Signal « Données partielles » mais sources manquantes affichées comme zéro | Ne pas copier le repli silencieux ; exposer les disponibilités et afficher « — » / source indisponible pour les agrégats affectés |
| Erreur totale / actualisation | Bouton de rafraîchissement du serveur | Premier échec peut laisser des zéros ; actualisations simultanées non verrouillées | État d'erreur initial explicite, conservation du dernier succès lors d'un échec de reprise, requête unique, annulation au démontage et date du dernier succès |
| Sécurité | Modèle propre FEVOCO | Sessions, autorisations et filtre territorial centralisés | Gardes inchangées ; agrégation après les lecteurs bornés par le périmètre ; pas de nouvelle autorisation ni de lecture de données personnelles en production pour ce lot |

## Plan et critères de sortie

1. Préparer le contrat de synthèse et le chargeur partagé. Fixtures : comptes exacts, six familles, équipes conservées, lignes sans identité valide exclues comme dans la référence, sources indisponibles distinctes des sources vides, aucun nom/e-mail/identifiant individuel dans la réponse de synthèse.
2. Brancher la vue agrégée sur l'API existante et harmoniser l'écran : grille, huit KPI, ordre des sections/colonnes et actualisation. Préserver les états gelés et les règles FEBACO.
3. Vérifier erreurs, état vide, reprise, double actualisation, clavier et responsive sur composants réels avec API simulée ; comparer au rendu des vrais composants analytiques FEVOCO sur fixtures.
4. Tests ciblés de données et d'API, typage/lint, build séquentiel et documentation des résultats réels. Aucun test de charge, aucun accès Observability Plus ni changement d'offre.

## Points conservés et limites initiales

Le chargeur doit garder la lecture interne des saisons et des référentiels utiles même si Paramètres est en préparation. Compétitions, Équipes nationales, Activités et Documents ne doivent pas être relus pour remplir des cases désactivées. Les groupes d'affiliation se comptent avant toute pagination, comme les tests existants l'imposent.

La date d'actualisation représente le chargement de la vue, avec le cache Sheets existant, pas une garantie de lecture physique instantanée de Google. Nombre de lectures logiques, appels externes, volume de réponse, CPU actif et attente réseau ne sont pas équivalents. Aucun gain Vercel chiffré ne sera annoncé sur la seule lecture du code.

Pas de décision métier nouvelle nécessaire pour ce lot : il agrège et présente les règles existantes. La coordination affiliation/licence demeure un lot distinct, seulement étudié à ce stade. Statut initial : rapport et plan **préparés**. Résultats à compléter après implémentation.

## Résultat du lot

Précision demandée après livraison : dans la synthèse générale uniquement, les quatre KPI Compétitions, Résultats de compétitions, Équipes nationales et Résultats nationaux affichent désormais `0`. Ces zéros sont des valeurs de présentation demandées, pas des comptes mesurés : les modules restent indisponibles et aucune lecture supplémentaire n'est déclenchée. Les sections détaillées gardent « Bientôt disponible ».

**Développé** : huit KPI dans l'ordre FEVOCO et grille responsive à quatre colonnes sur grand écran ; tableaux et sections Affiliations/Licences distincts ; conservation des quatre niveaux territoriaux FEBACO et des six familles d'acteurs. Compétitions, équipes nationales, activités et documents restent « Bientôt disponible », sans lectures de ces quatre blocs.

Le nouveau mode `GET /api/dashboard?view=summary` calcule les agrégats côté serveur après application des lecteurs bornés au périmètre. La réponse ne contient ni fiches personnelles, ni identifiants individuels, ni coordonnées. Le contrat historique sans `view=summary` reste disponible. Le client n'importe que le type de synthèse ; aucun lecteur Sheets n'est embarqué dans cette page. Aucun changement de schéma, de mutation, de numéro de licence ou de calendrier. Les référentiels de synthèse se limitent à `STATUTS_AFFILIATION` et `STATUT_LICENCE`, sans altérer les lectures du contrat historique.

Une source indisponible est distincte d'une source valide vide : « — », message explicite et tableau indisponible plutôt qu'un zéro fictif. Une actualisation échouée conserve les chiffres et l'horodatage du dernier succès. Les requêtes concurrentes sont empêchées et une requête en cours est annulée au démontage. La date est affichée en heure de Kinshasa.

### Vérifié localement

- 31 tests exécutés, 31 réussis : synthèse, totaux avant pagination, statuts et familles de licences FEBACO, sources absentes/vides, confidentialité de la réponse, filtrage ligue, contrat API historique et agrégé, sessions, droits, révocation, CSRF, modules indisponibles et KPI entente.
- `npm.cmd run typecheck` : réussi. La commande `lint` du dépôt est un alias de ce contrôle ; aucun lint ESLint indépendant n'est configuré.
- Build final tenté avec `npm.cmd run build -- --webpack` et `NEXT_FONT_GOOGLE_MOCKED_RESPONSES` pointant vers le fichier local déjà utilisé par les lots précédents : **compilation réussie en 62 s**, puis contrôle TypeScript Next.js resté sans résultat et machine fortement ralentie. Ce seul build a été interrompu, sans interrompre le serveur de développement préexistant. **Build complet non validé** : ni génération des pages ni finalisation confirmées. Aucun diagnostic de mémoire ou de cause précise n'est établi. Le contrôle TypeScript autonome ci-dessus avait réussi. Les téléchargements Google Fonts sont simulés par les polices locales dans cette tentative ; le téléchargement réseau standard n'a pas été vérifié. Aucune configuration source n'a été changée pour contourner ce contrôle.
- `node scripts/verify-dashboard-ui.cjs` : 7 scénarios réussis, aucune erreur JavaScript. Page FEBACO réelle montée sur API simulée, CSS source et police locale existante ; largeurs 1440, 768, 390 et 320 px, ordre des neuf sections, chargement sans faux KPI, actualisation par Entrée, double clic sans requête supplémentaire, erreur initiale/reprise, source partielle et conservation du dernier succès. Captures dans [dashboard-preuves](dashboard-preuves/). Absence de débordement horizontal du document ; les tableaux gardent leur défilement interne de référence.
- Comparaison locale avec les vrais composants analytiques FEVOCO sur une composition isolée de huit KPI. Cette comparaison ne couvre pas sa page serveur complète, son shell authentifié ni ses données réelles. Relecture du rendu mobile FEBACO effectuée.
- `git diff --check` : réussi ; avertissements de conversion LF/CRLF sans erreur de whitespace. Relecture des hooks, du chargement unique, de l'import de type et des annonces accessibles effectuée.

### Non vérifié et non publié

Aucune connexion réelle, lecture de classeur réel pour les recettes, mutation Google, mesure CPU Vercel ni mesure d'appels externes n'a été effectuée. Le test de chargement observe cinq lectures **logiques par lots** sur adaptateur injecté, et deux feuilles de référentiels ; il ne démontre pas cinq requêtes HTTP Google physiques. Aucun gain chiffré de facturation n'est revendiqué. Les recettes navigateur portent sur la page isolée et des données fictives, pas sur une session de production.

Vérifications restantes : terminer un build complet dans une session disposant de ressources suffisantes, puis vérifier le dashboard dans le shell authentifié avec un compte autorisé. Aucun de ces contrôles n'est présenté comme acquis.

Le diagnostic temporaire de login reste extérieur au lot. FEVOCO est resté inchangé, y compris ses trois modifications locales préexistantes. Aucun blocage de schéma ni décision métier nécessaire pour ce lot. **Non publié** : aucun commit, push ou déploiement.

### Diff et retour arrière

Le diff exact de sources et de tests, relatif à l'état local au début de cette mission, est fourni dans [dashboard-lot.patch](dashboard-lot.patch), avec [liste des fichiers](dashboard-fichiers.txt) et [statistiques](dashboard-diff-stat.txt). Il exclut les lots territoriaux, acteurs, navigation et login préexistants. Les deux assertions statiques de tests qui visaient l'ancien transport et l'ancienne composition ont été adaptées ; les tests de comptes existants sont conservés et complétés par des fixtures du nouveau chargeur.

Pour revenir uniquement sur ce lot : conserver les évolutions ultérieures, vérifier d'abord `git apply --reverse --check --ignore-whitespace docs/reprise-febaco-2026-11-24/dashboard-lot.patch`, puis appliquer son inverse seulement si le retour est décidé et si aucun conflit n'existe. Le contrôle à blanc de l'inverse a réussi ; aucun retour arrière n'a été exécuté. La documentation et les captures peuvent être conservées comme trace. Aucun `reset` ni remplacement global n'est nécessaire.
