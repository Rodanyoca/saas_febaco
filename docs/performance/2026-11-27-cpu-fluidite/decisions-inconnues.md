> Édition révalidée le 27 novembre 2026 : sources applicatives, 37 documents de référence et scripts historiques identiques à la base mesurée. Les mesures CPU ci-dessous restent celles du 26 novembre, non relancées ni présentées comme nouvelles. Les 11 groupes de contrôles et les neuf scénarios clients ont été rejoués le 27 ; voir [actualisation](actualisation.md). Aucun correctif applicatif.

# Décisions confirmées, inconnues et limites

## Décisions métier à ne pas rouvrir

- Créer l'athlète ne change que son identité pérenne ; affiliation et licence sont des actions distinctes. Pas d'inscription coordonnée importée depuis FEVOCO.
- Une affiliation active doit être unique ; la précédente est clôturée la veille du nouveau début. Un début actif futur est refusé dans la règle actuelle.
- Une licence est liée à une affiliation effective active au moment de sa création ; son numéro FEBACO est attribué à vie et conserve ses zéros.
- Une seule ligne par athlète/saison : une ancienne licence de la même saison sur une affiliation terminée bloque une nouvelle création, sans réaffectation ou réécriture automatique.
- Statut enregistré, saison/calendrier, numéro à vie et validité effective sont distincts. Une cellule de numéro dans la liste n'est pas une preuve complète de validité actuelle ; la fiche affiche les deux états avec leurs libellés.
- Ligues → Ententes → Clubs ; équipes de club et clés composées de contacts conservées. Pas de nouveaux niveaux ni de refonte Compétitions/Performance/national.

**Aucune nouvelle décision métier bloquante pour L1 ou les filtres précoces de L2.** Le code et les prototypes donnent un plan technique testable. Aucun arbitrage de calendrier/numérotation n'est inventé pour optimiser.

## Inconnues, impact et action minimale

| Inconnue | Impact concret | Action utile, sans rouvrir les règles |
|---|---|---|
| Séquence exacte du porteur sur première navigation réelle | Le scénario initial isolé ne reproduit pas tout le « chargement → vide → chargement » ; le correctif focus pourrait n'expliquer qu'une partie du symptôme | Une observation authentifiée sanitisée, filmstrip/Network et initiateurs ; noter actions exactes et dev/production |
| Version servie FEBACO/FEVOCO/COC | Une correction locale peut être absente du déploiement ; impossible d'y attribuer le symptôme ou un gain | Lire projet/équipe/alias/deployment/SHA/UTC avec accès autorisé ultérieur ; aucun lien ni connexion créé ici |
| Volumes réels et distributions d'historiques | Les coûts augmentent sur fixtures, mais le poids de chaque chemin dans les factures ou lenteurs réelles reste inconnu | Utiliser les volumes déjà disponibles ou la réponse normale autorisée ; aucune lecture massive juste pour compter |
| Fréquence des événements, navigation et remount réels | Deux événements du harnais prouvent un mécanisme, pas combien de fois il est sollicité par jour | Observer un parcours réel borné ; séparer focus, visible, saison, mutation, StrictMode et RSC |
| Chaleur/efficacité des caches et configuration réelle | TTL par défaut et cache module ne prouvent pas un taux de hit ni une économie réseau | Observation passive ou sandbox SDK ; ne pas lire/afficher les secrets ni changer TTL/offre |
| Coût proxy/session/scope | Non inclus dans les chronos clients et CPU métier ; peut expliquer une attente additionnelle | Mesure dédiée sur source réelle avec adaptateurs de sécurité simulés, puis trace autorisée ; conserver fraîcheur |
| SDK, retries et serveur après AbortController | Un fetch annulé peut avoir déjà coûté du CPU/réseau serveur | Corréler journaux bornés et requêtes, contrôler une chaîne simulée ; aucune promesse d'annulation totale |
| Écritures externes, formules, synchroniseurs et instances | Un cache plus long ou une purge réduite peut servir des droits/labels/données anciens | Établir dépendances réelles avant L5 ou tout cache enrichi. Les inspections COC datées ne prouvent rien pour les classeurs FEBACO |
| Horloge et passage de minuit | Le jour construit par ligne peut varier dans une longue réponse ; les prototypes sont comparés au jour figé | Tests 23:59/00:00 Kinshasa, bornes inclusives ; aucun jour persistant mis en cache |
| Conservation Next au retour | Le remontage contrôlé ne certifie pas le Router Cache ou une préservation d'état réelle | Observer retour et réouverture dans le même mode Next/version, sans remplacer le bundler |

Les inconnues d'environnement/observabilité ne sont pas des décisions métier demandées au porteur. Aucun besoin de modification de classeur n'est établi pour les premiers lots.

## Questions de conception technique restantes pour les futurs correctifs

1. Quelle identité de contexte session/périmètre permet de garder des données déjà autorisées pendant une relecture ? Si elle n'est pas démontrable, conserver une transition cohérente sans ancien dossier ; ne pas partager un cache client par simple URL.
2. Comment définir l'intention de reprise et préserver une invalidation survenant pendant une demande ? Un délai de regroupement d'événements ne doit pas devenir un timeout d'indisponibilité.
3. Quelle priorité des doublons doit être explicitée dans l'agrégateur club avant de retirer un tri ? Conserver la règle actuelle et les diagnostics tant qu'une autre n'est pas approuvée ; aucune correction de données dans un lot CPU.
4. Quel contrat exact pour `fresh` : ignorer cache seul, ne pas joindre une ancienne promesse, ou garantir lecture postérieure à une écriture ? Spécifier séparément génération du cache, réponse à un appelant ancien et confirmation de mutation.

Ce sont des choix à préciser par tests/contrats dans les lots, pas des motifs pour implémenter une hypothèse pendant l'étude.

## Statuts de sortie

| Objet | Statut |
|---|---|
| Étude, cartographie, chronologies et lots | **Préparé** |
| Scripts de diagnostic et prototypes isolés | **Développé** comme outils d'étude uniquement |
| Services/équivalences/scopes/session/cache/mesures | **Vérifié localement** sur périmètre explicite et données synthétiques |
| Neuf scénarios clients | **Observés localement** ; contrat cible anti-duplication encore rouge attendu |
| Réduction CPU Vercel, parcours authentifié complet, versions actuellement servies | **Non vérifié** |
| Correctifs applicatifs L1–L5/S | **Préparés, non développés dans l'application**, pas de modification autorisée ici |
| Publication / usage réel de ces correctifs | **Non publié, non éprouvé en usage réel** |

Les rapports historiques restent associés à leurs propres statuts (par exemple COC F1/A1 publié à la date du rapport, FEVOCO CPU du 23/11 local non publié à sa clôture). Ils ne changent pas les statuts de cette étude.
