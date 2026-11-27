# Affiliation active unique — règle confirmée

Décision du porteur le 25 novembre 2026, dans le parcours Athlètes : une seule affiliation active par athlète, toutes équipes confondues. Créer une nouvelle affiliation active clôture l'ancienne à la veille de sa date de début. Le début de la nouvelle est aujourd'hui ou dans le passé, jamais futur. Identité et licences restent des actions indépendantes ; aucune licence ne doit être créée, modifiée ou désactivée par ce parcours.

Base FEBACO locale `main`, SHA `47f8f00e74e4401cc1e41a275d87dbdf76f46966`, changements précédents conservés. Copies ciblées avant lot dans `.next/cache/affiliation-active-delivery`. Le lot de préchargement des référentiels et de retrait du passeport en création est terminé et vérifié séparément.

## Écart constaté

`lib/affiliations.ts` refuse un chevauchement uniquement pour une même équipe. Deux affiliations SAF001 d'un même athlète dans deux équipes peuvent donc coexister. La création n'écrit qu'une nouvelle ligne et ne clôture pas l'ancienne. Les tests précédents vérifient l'idempotence et la relation équipe/club, pas l'unicité globale demandée.

## Mise en œuvre prévue

1. Planifier la transition sans écriture : valider les dates réelles, refuser début futur, début identique/antérieur à celui de l'affiliation à clôturer, identifiant ambigu et conflit d'historique ; conserver zéros initiaux et informations non modifiées.
2. Valider SAF002 avant clôture, puis envoyer nouvelle ligne et clôtures dans une seule requête groupée via l'adaptateur existant, avec contrôle des lignes attendues et de l'absence du nouvel ID.
3. Sérialiser les mutations locales d'une même feuille, relire frais et confirmer le résultat avant succès. Une nouvelle tentative identique ne doit pas recréer la ligne. Les mises à jour ne doivent pas permettre de réactiver une deuxième affiliation.
4. Mettre à jour le panneau et sa synthèse après succès, sans écrire dans identité ou licences. Recettes sur adaptateurs uniquement, aucune donnée Google réelle.

La sérialisation dans un processus n'est pas un verrou distribué entre instances. Les contrôles de snapshot et de relecture détectent des conflits mais ne constituent pas une transaction conditionnelle Google ; cette limite doit être explicite, sans revendiquer une garantie de concurrence distribuée inexistante.

## Réalisation

La création active et les mises à jour actives d'athlète utilisent l'adaptateur groupé existant, avec des préconditions optionnelles : les lignes clôturées doivent correspondre au snapshot lu et le nouvel ID doit être absent. Un ID dupliqué ou un snapshot modifié est refusé avant écriture. Les colonnes inconnues et les autres données des lignes sont préservées par le mapping d'en-têtes. Les autres consommateurs de l'adaptateur restent compatibles sans précondition.

Les écritures conditionnées ciblent uniquement les cellules fournies et réellement modifiées, au lieu de réécrire la ligne entière. Les colonnes inconnues ou calculées ne sont donc pas réécrites. Les doublons d'en-têtes concernés sont refusés. Un contrôle supplémentaire de l'adaptateur vérifie explicitement l'absence d'écriture dans la colonne inconnue et la compatibilité des appels historiques sans précondition.

Pour ces écritures conditionnées, aucune répétition aveugle de l'appel d'écriture n'est lancée après une erreur de transport. Le service relit les données : un résultat réellement présent et cohérent peut être confirmé malgré une réponse perdue ; sinon il renvoie une erreur ou un conflit, conserve les informations de saisie et invite à vérifier/reprendre la même tentative. La répétition identique ne crée pas un doublon, même si la ligne a été clôturée par une opération ultérieure.

Les dates futures, fictives, identiques ou antérieures au début de l'affiliation à clôturer sont refusées sans écriture. Les dates historiques sont normalisées pour la comparaison, sans réécriture de leurs autres champs. Plusieurs anciennes affiliations actives ne sont clôturées que si leurs périodes et identifiants sont valides ; aucune correction globale des classeurs n'est exécutée. Une fin déjà antérieure reste inchangée, pour ne pas prolonger rétroactivement une affiliation.

Le panneau explique la clôture et la séparation des licences, borne le début actif à aujourd'hui et recharge les affiliations après confirmation du service. Le callback de la fiche/synthèse reçoit alors les deux états réels. Une erreur de date reste près du champ ; une réponse sans affiliation confirmée ne produit pas de succès. Aucune création d'identité ou de licence n'est appelée par ce parcours.

Google décrit l'atomicité de ses requêtes et l'exécution groupée, tout en distinguant les modifications concurrentes de tiers : [limites et atomicité Sheets](https://developers.google.com/workspace/sheets/api/limits), [spreadsheets.batchUpdate et collaboration](https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets/batchUpdate), [values.batchUpdate utilisé par cet adaptateur](https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets.values/batchUpdate). Ces sources ne constituent pas une preuve de mutation réelle ni un verrou transactionnel entre lecture et écriture. Les tests du lot utilisent des clients simulés.

## Vérifications exécutées

- La reproduction initiale sur `mutateAffiliation` a échoué dans les cinq cas initiaux : précédente restant SAF001, dates non refusées, absence d'écriture groupée, réactivation et collision d'ID lors de deux créations locales concurrentes.
- Après correction : **76 tests ciblés réussis**, dont huit cas de transition et un test de l'adaptateur réel avec client Google simulé. Couverture : veille calendaire bissextile, fin déjà antérieure conservée, autres athlètes inchangés, dates futures/identiques/antérieures/fictives, références ambiguës, statut SAF002 absent, absence de clôture partielle, réponse perdue, confirmation indisponible puis reprise unique, rejeu d'une ligne depuis clôturée, ID distincts et une seule active après créations locales simultanées. Non-régression affiliations, licences, identité, droits, révocations, périmètres, KPI Club et synthèse Athlète également exécutée.
- `node scripts/verify-affiliation-active-ui.cjs` : deux scénarios réussis, sans erreur JavaScript. Panneau réel sur API simulée : relecture après succès, callback recevant l'ancienne terminée et la nouvelle active, double soumission bloquée, borne de date, refus près du champ sans fermeture ni faux succès. Aucun appel d'identité/licence par ce panneau. [Capture et résultats](affiliation-active-preuves/).
- `node scripts/verify-athlete-interfaces-ui.cjs` : 12 scénarios réussis après modification ; fiche, liste, formulaires, clavier, lecture seule et états d'erreur sur fixtures. Aucun compte réel ni téléversement réel.
- `npm.cmd run typecheck` réussi ; `lint` est son alias, aucun ESLint indépendant configuré. `git diff --check` et contrôle à blanc de l'inverse du patch réussis.
- Build final `npm.cmd run build -- --webpack` **réussi sur la version finale avec écritures par cellules** : compilation, TypeScript Next.js, génération de 50 pages et traces terminés. Exécution séquentielle, plafond mémoire du processus 2048 Mo, réponses Google Fonts locales existantes ; aucune configuration source modifiée, téléchargement réseau standard des polices non vérifié. Les 76 tests ont été réexécutés après le durcissement des cellules et restent tous réussis.

**Implémenté et vérifié localement sur simulations ; non publié.** Pas de mutation Sheets/Drive, commit, push ou déploiement. Le transport Google et la concurrence entre plusieurs instances restent non vérifiés. La garantie stricte multi-instance n'est pas assurée par ce lot : un contrôle de snapshot suivi d'une écriture ne constitue pas un compare-and-swap distribué. Aucun nouveau stockage/verrou ou changement d'offre n'a été introduit.

## Diff et retour arrière

[Patch exact](affiliation-active-lot.patch), [fichiers](affiliation-active-fichiers.txt), [statistiques](affiliation-active-diff-stat.txt) : comparaison aux copies locales de début du lot. Les lots d'harmonisation et de préchargement précédents sont exclus.

Si un retour est décidé : contrôler d'abord `git apply --reverse --check --ignore-whitespace docs/reprise-febaco-2026-11-24/affiliation-active-lot.patch`, tenir compte des évolutions ultérieures puis appliquer l'inverse uniquement après revue. Le contrôle à blanc a réussi, aucun retour arrière effectué.
