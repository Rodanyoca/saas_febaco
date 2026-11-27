> Édition révalidée le 27 novembre 2026 : sources applicatives, 37 documents de référence et scripts historiques identiques à la base mesurée. Les mesures CPU ci-dessous restent celles du 26 novembre, non relancées ni présentées comme nouvelles. Les 11 groupes de contrôles et les neuf scénarios clients ont été rejoués le 27 ; voir [actualisation](actualisation.md). Aucun correctif applicatif.

# Caches, fraîcheur et invalidations

Constats sur le code local. Les TTL indiqués sont les **valeurs par défaut** du code ; aucune valeur de secret/environnement réel n'a été affichée. Les substitutions d'environnement dans le chargeur de diagnostic sont des objets locaux au processus de test, pas une modification de configuration de l'application.

## Registre FEBACO

| Données | Clé | TTL | Portée | Erreurs / repli périmé | Invalidations | Dépendances et écritures externes |
|---|---|---|---|---|---|---|
| Cellules brutes `readCache` | classeur + nom d'onglet minuscule + plage canonique | Opérationnel 120 s, référentiel 900 s, configurables | Module/instance Node, non distribué ; cellules non encore filtrées par droits | Repli sur ancienne valeur si quota, pas sur toute erreur ; âge maximal du repli non borné par ce code | `clearSheetCache` par onglet, mutations courantes en succès/échec selon helper | Toute jointure est recalculée ; une écriture externe/invalidation d'une autre instance n'est pas propagée ici. Référentiels/structures canoniquement A:ZZ ; licences/affiliations gardent des largeurs distinctes. |
| `pendingReads` + `queuedReads` | même clé brute ; file par classeur + bloc | Jusqu'à fin de promesse ; pas un TTL métier | Module/instance | Erreur partagée puis promesse supprimée ; un consommateur annulé ne prouve pas arrêt SDK | Pas de génération dans `clearSheetCache`, pas de purge du pending | `fresh:true` ignore valeur valide mais rejoint un pending ordinaire de même clé. Course reproduite C. |
| `pendingBatchReads` | classeur + ensemble des onglets manquants trié | Durée de lecture | Module/instance, séparée de single | Repli quota seulement si toutes valeurs précédentes présentes ; `fresh` exclut les valeurs candidates | Valeurs réinsérées après SDK sans garde de génération | Single et batch concurrents peuvent déclencher deux SDK simulés sur la même SAISON ; les clés de promesse ne sont pas unifiées. |
| Conversion des cellules | Aucune mémo de `sheetValuesToRows` | Aucun | Un appel | Erreurs visibles selon appelant | Sans objet | Même à chaud, normalisation d'en-têtes et conversion/trim de toutes les lignes précèdent le filtre territorial. Un hit cache brut n'est pas zéro CPU. |
| Clients Google authentifiés | Instances lecture/écriture/Drive séparées | Vie du processus | Module/instance | SDK et wrapper de requête ; pas cache métier | Pas une invalidation de données | Réutilisation utile déjà présente ; ce n'est ni un cache d'autorisation ni un agrégat. |
| Annuaire de sécurité `DirectoryCache` | Snapshot de l'annuaire entier, index ID/e-mail/grants | 10 s **depuis le début** de lecture | Module/instance ; pending non-fresh partagé | **Aucun repli périmé.** Snapshot dont lecture dépasse sa fenêtre rejeté ; panne après expiration refuse | Génération, suppression valeur/pending ; invalidations utilisateurs | Seules modifications locales connues invalident cette instance ; borne existante de sécurité, jamais à prolonger pour un gain CPU. |
| Tables du repository utilisateurs | Nom d'onglet dans l'adaptateur ; pending global par classeur + ensemble d'onglets | Vie de l'adaptateur pour ses tables ; durée de promesse globale | Adaptateur/requête, module pour pending | timeout SDK 15 s, retry false ; erreur traduite en source indisponible | Suppression table et `invalidateDirectory` sur USERS/USER_AUTORISATIONS | Le snapshot d'autorisation déjà validé est réutilisé par `getSessionUser` dans le handler. Proposer cette déduplication comme absente serait faux. |
| Saison courante | Pas de valeur courante conservée dans `loadSeasonSettings` | Batch SAISON/PARAMETRES_SYSTEME toujours `fresh:true` | Requête ; pendingBatch peut encore se partager | Mauvais schéma/paramètre/panne = erreur, pas année déduite | Invalidation de PARAMETRES_SYSTEME après mutation confirmée | Lecture fraîche nécessaire pour changements inter-instances ; ne pas remplacer par l'année ni supprimer la confirmation. |
| Formulaire d'identité | Référentiels par famille dans `ActorEditor` | Vie du composant | Client, non persistant | Réessai explicite ; échec ne devient pas options fictives | Démonter, changer famille ou perdre droit UI annule/abandonne | SEXES uniquement pour Athlète. Options préchargées après connaissance du droit UI, pas un cache de données personnelles. |
| Formulaire licence | Options de saison/statut et résultat d'admissibilité | Vie de l'instance et lecture par saison ouverte | Client | Erreurs explicites, annulation éligibilité, garde de soumission | Réessai/réouverture/saison selon effets | N'introduit pas de lecture d'acteurs dans `view=options`. Options à ne pas partager entre comptes sans identité de contexte. |
| Listes et fiches | États React et mémos tri/filtre | Vie des composants ; comportement Next réel non mesuré | Client | Liste masque tableau en relecture ; erreur le cache ; fiche réinitialise sections | Révisions, focus/visible, mutation, changement d'ID, remontage | Aucune persistance globale de dossier personnel ajoutée. Conservation inter-route par Next inconnue ici. |
| HTTP / route | `Cache-Control: private, no-store` des routes protégées ; fetch `no-store` | Pas de cache HTTP partagé autorisé | Réponse/navigation | Pas de repli HTTP déclaré par ces handlers | Contrôles serveur au nouvel accès | Ne supprime ni cache SDK/Sheets ni Router Cache/RSC. Les traiter comme un mécanisme unique serait erroné. |

## Courses reproduites, sans correctif

`checks.cjs` exécute le vrai `lib/google-sheets.ts` avec SDK simulé :

1. Deux lectures single concurrentes de même clé → un SDK simulé ; lecture suivante chaude → zéro SDK supplémentaire ; expiration contrôlée → un SDK supplémentaire.
2. Une lecture V3 est en cours ; invalidation ; une lecture `fresh:true` de même clé rejoint cette promesse ; sa fin stocke V3 ; une lecture suivante retrouve V3. La version source V4 préparée entre-temps n'est pas relue. **C : ancien résultat après invalidation, pas une supposition.**
3. Single SAISON et batch SAISON démarrés simultanément → deux appels SDK simulés. Unification éventuelle à étudier ; aucun chiffre de requête réelle Google.
4. Annuaire : pending partagé à froid ; panne après expiration refusée ; lecture plus longue que la fenêtre refusée. Ne pas corriger la course du cache métier en ajoutant un repli périmé de droits.

La purge appelée directement reproduit la même fonction que celle utilisée par les helpers d'écriture ; aucune mutation Google n'a été nécessaire. Elle ne prouve pas la fréquence de cette course sous trafic réel. Une réparation doit distinguer **empêcher la réinsertion** et **empêcher un appelant de recevoir une lecture ancienne déjà commencée** : COC C1 ne promet pas automatiquement la seconde garantie.

## Références comparées

- **FEVOCO** `lib/google-sheets.ts` : `unstable_cache`, 30 s, clés single/batch distinctes, tags par onglet, promesses en cours ; `fresh` appelle directement les fonctions de lecture. `sheet-read-batcher.ts` réunit les plages de même classeur et chevauchements de largeurs dans sa fenêtre, avec repli par onglet si plage invalide. Ce n'est pas une copie directement équivalente aux clés FEBACO.
- **COC** `lib/google/sheets.ts` : caches de lignes/en-têtes au `globalThis` du processus, TTL par défaut 300 s, générations globales/classeur/source et promesses ; pas un stockage distribué. `runSheetMutation` conserve une purge globale après écriture. C2, décrit comme préparé dans un document intermédiaire, n'est donc pas une optimisation globale acquise à importer.
- **COC F1/S1** : repository utilise une table fraîche et cohérente pour en-têtes/lignes ; politique de bloc et révocation explicites. Les garanties sont à préserver, même si elles coûtent des lectures. Le contrat d'annuaire FEBACO est différent et déjà protégé contre le repli périmé.

## Reprises, concurrence et attentes

FEBACO `lib/google-request.ts` : défaut 10 s pour demande Google, deux reprises idempotentes possibles, concurrence lecture 3 / écriture 1, backoff avec jitter et `Retry-After`. Certaines écritures conditionnelles sont explicitement non reprises. Les valeurs configurées et la politique SDK effective n'ont pas été profilées ; ne pas transformer ces défauts en une borne exacte de durée HTTP globale.

FEVOCO a une attente `Promise.race` avec limite 20 s et un retry borné : le dépassement de cette attente n'est pas une preuve d'annulation de la requête Google sous-jacente. Aucun mécanisme de « réponse indisponible plus rapide » n'est recommandé. Le temps en file du sémaphore, réseau, retry, calcul et sérialisation doivent être distingués avant toute modification.

## Dépendances à établir avant de réduire une invalidation

| Source modifiée | Consommateurs |
|---|---|
| Identité ATHLETES | Listes/détails, labels d'affiliations/licences, membres de clubs, contacts et dashboard |
| ATHLETE_AFFILIATIONS | Territoire autorisé, club courant/première affiliation, validité effective, admissibilité, membres de clubs, dashboard |
| ATHLETE_LICENCES | Colonne de saison courante, numéro à vie, historique, synthèse club, membres de club, dashboard |
| SAISON / PARAMETRES_SYSTEME / statuts | Numéros courants, formulaires, synthèses, équipes et consommateurs futurs ; fraîcheur de saison distincte de statut |
| Structures / contacts | Relations parent/enfant, scope, affiliations et licences enrichies, coordonnées, compteurs et dashboard |
| USERS / USER_AUTORISATIONS | Sessions, versions, blocs, navigation et écritures ; jamais une invalidation business seulement |

Les jointures sont refaites aujourd'hui : pas de cache enrichi global à découper. Changements externes, synchroniseurs et formules inter-classeurs ne sont pas inventoriés en ligne dans cette mission. Pas de recommandation de TTL accru ni de purge réduite sans ce complément.
