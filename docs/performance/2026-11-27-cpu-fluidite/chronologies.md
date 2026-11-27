> Édition révalidée le 27 novembre 2026 : sources applicatives, 37 documents de référence et scripts historiques identiques à la base mesurée. Les mesures CPU ci-dessous restent celles du 26 novembre, non relancées ni présentées comme nouvelles. Les 11 groupes de contrôles et les neuf scénarios clients ont été rejoués le 27 ; voir [actualisation](actualisation.md). Aucun correctif applicatif.

# Chronologies Athlètes et Licences

## Ce qui est réellement observé

Les fichiers `mesures/browser/*.json` enregistrent les débuts/réponses de fetch et les changements visibles échantillonnés après mutations du DOM, au rythme de rendu. Les initiateurs CDP conservent type et cinq premières trames (fonction/ligne/colonne du bundle de diagnostic), jamais cookies, corps réels ou identités de production. Le rattachement aux fichiers applicatifs est établi séparément par le code.

Conditions : Chromium isolé, vrais composants clients, 24 acteurs synthétiques, réponses API interceptées, pas de Next serveur/proxy/RSC ni session réelle. Délais injectés : liste 160 ms, identité de fiche 40 ms, affiliations 250 ms, historique licences 500 ms, liste lente 1 600 ms. Ce sont des stimuli de diagnostic, pas des mesures Google. Le début de navigation inclut chargement/parsing du bundle de harnais ; il n'est pas comparable au TTFB d'une application déployée.

FEVOCO reçoit ses identités comme props déjà prêtes ; sa promesse de licences est retenue 500 ms. **Ne pas comparer ses millisecondes initiales avec le fetch FEBACO pour conclure à une supériorité de vitesse.** La comparaison porte sur orchestration et stabilité des identités déjà reçues.

## Chronologie issue du code — à confirmer en navigation authentifiée

| Parcours | Chaîne et dépendances | Premier affichage utile / secondaire | Rechargements et réserve |
|---|---|---|---|
| A. Ouvrir liste | Navigation/RSC → proxy/session/blocs → montage client. Effet GET Athlètes ; `ActorEditor` lit séparément `/api/auth/me`, puis SEXES si droit UI. API : garde/périmètre → identités + âge + saison fraîche en parallèle → licences si saison configurée → index/normalisation → JSON → état React | Tableau autorisé seulement après réponse réussie ; informations de licence déjà dans les lignes. Options de création non indispensables aux lignes. | Un GET métier initial dans la fixture ; effets de développement/StrictMode/préchargement et fréquence de production non mesurés. |
| B. Lignes et Licence | `setAthletes(cleaned)` + `setSeason` puis `setLoading(false)` ; tri/mémo, filtre et pagination locaux | Pas de waterfall HTTP « lignes puis licence » dans ce client. Une saison absente conduit à cellules vides avec avertissement après succès, pas à une licence provisoire. | Vue temporairement cachée pendant chaque relecture ; tableau et état de filtres restent montés. Une licence inactive/absente peut donner une cellule vide légitime. |
| C. Ouvrir fiche | Route d'identité + `getSessionUser` UI en parallèle. Le handler individuel ne lit ni saison ni licences. Après `athlete.id`, montage des panneaux et effet d'historique | Identité exploitable après son GET. Club, première affiliation et numéro à vie attendent leurs lecteurs secondaires. | L'ID pourrait permettre des lectures indépendantes plus tôt, mais précharger sans règle d'autorisation et besoin confirmé créerait des appels pour fiches inconnues. Proposition non implémentée. |
| D. Fiche initiale | Identité → état parent non loading → `AffiliationsPanel` et historique licence ; options d'identité et de licence si édition autorisée | Synthèse partielle explicitement « Chargement… » ; affiliations et licence deviennent prêtes indépendamment | Une transition vers fiche incomplète est documentée et observée ; pas un message « aucun » prématuré démontré. Les historiques sont voulus pour la synthèse. |
| E. Section/panneau Licence | Historique déjà lancé après identité ; aucun onglet existant à ouvrir. Bouton Ajouter/renouveler ouvre immédiatement le panneau ; options préchargées, puis admissibilité après choix de saison | Champs fixes immédiatement ; admissibilité et numéro connus après réponse ; pas de succès avant POST confirmé | Ne pas confondre chargement de l'historique et vérification d'admissibilité. L'option lente ne doit pas vider l'identité. |
| F. Retour liste | FEBACO : `router.back()` ; conservation effective dépend de Next/navigation. FEVOCO : `setSelectedAthlete(null)` dans le même `AthletesClient` | FEVOCO réutilise ses lignes/filtres déjà en état. FEBACO, si remonté, recommence GET et options ; si conservé, comportement à observer réellement | Le harnais vérifie un démontage/remontage explicite, pas le cache réel d'App Router. Aucune fréquence de remount affirmée pour la production. |
| G. Réouvrir fiche | Si nouveau montage FEBACO : identité puis deux historiques et options. FEVOCO : détail local remonte avec les lignes parent, historique GET à nouveau | FEVOCO dispose de l'identité sans second GET d'identité ; son historique reste asynchrone | Cache Sheets chaud peut réduire les requêtes physiques ; ni cache client des historiques ni taux de hit de production mesurés. |
| H. Après mutation de test | Licence : POST simulé confirmé → `licencesRevision` → `setLicencesLoading(true)` + `setLicences([])` → GET → données. Affiliation : confirmation, lecture du panneau, signature modifiée → relecture licence | Identité conservée ; numéro de synthèse et historique repassent par chargement | Réinitialisation de la section réellement observée après POST de fixture. La relecture est nécessaire ; effacer toute donnée déjà autorisée ou relire plusieurs fois ne l'est pas automatiquement. |

Les gardes et le scope précèdent les services dans le vrai serveur, mais leur durée n'est pas dans les traces de composants isolés. Les `GET /api/auth/me` de l'interface sont distincts des contrôles serveur : leur nombre ne mesure pas le nombre de lectures d'annuaire ni un gain possible de sécurité.

## Reprise de visibilité : boucle étayée

```text
liste déjà affichée
  → focus : revision +1 → loading=true → tableau hidden → GET n
  → visibilitychange visible, tâche suivante : revision +1
  → AbortController annule le consommateur précédent
  → loading=true → GET n+1
  → réponse réussie → nouvelles lignes → loading=false → tableau visible
```

Deux GET supplémentaires sont observés dans cette séquence contrôlée. L'annulation client ne prouve pas l'arrêt de l'autorisation, des lectures Google ou des transformations déjà engagées ; les lecteurs ne reçoivent pas ici le signal HTTP comme garantie d'annulation.

`AffiliationsPanel` écoute également ces deux événements. `load()` conserve ses `items` en mémoire mais publie `{items: [], status: "loading"}` via `onRead`. Le résumé territorial parent repasse alors en chargement. Si la signature finale est identique, la fiche ne doit pas relire les licences par cette signature ; les effets de changement réel restent nécessaires. La recette spécifique de focus de fiche est conservée dans `febaco-detail-focus.json`.

## Comptage des transitions

- `mainLoadingEpisodes` : nombre d'entrées visibles en chargement principal ; il ne compte pas tous les commits React.
- `licenceLoadingEpisodes` / `affiliationLoadingEpisodes` : sections indépendantes.
- `contentResets` : passage de données principales visibles à non visibles ; peut être attendu lors d'un changement de route. Ce compteur ne prouve pas une affectation JavaScript `[]`.
- `loadingBlankLoadingObserved` : intervalle sans données principales, sans chargement principal ni erreur entre deux chargements. Il est distinct d'un état secondaire encore incomplet.
- `prematureEmptyObserved` : message de vide simultané à chargement principal dans les scénarios suivis. Les traces détaillées doivent être relues ; absence dans ces essais n'est pas garantie universelle.
- Temps jusqu'aux données : première trame utile visible ; temps de stabilité : dernier changement de classification suivi. Ce dernier n'est pas une mesure exhaustive de layout shift ou de toutes les animations.

La première ouverture isolée ne reproduit pas de vide prématuré ; le retour de focus reproduit le remasquage et la répétition. Une capture authentifiée complète reste requise pour expliquer exactement la succession rapportée par le porteur, incluant document/RSC, développement, cache, événements réels et volumes.

## Contrat d'affichage cible — à implémenter dans un lot ultérieur

1. **Initial** : un état cohérent jusqu'aux données principales autorisées ; aucune liste vide déduite d'un état initial. Ne pas attendre les référentiels de création pour montrer les lignes.
2. **Succès** : afficher identités et informations disponibles sans réécriture provisoire de statut. Si les licences sont séparées, indiquer leur chargement explicitement, sans fausse absence ; expliciter saison et nature du numéro.
3. **Secondaire** : affiliation, historique et options ont leur état propre ; une section lente ne replonge pas l'identité entière en chargement.
4. **Rafraîchissement** : une intention par clé/session/périmètre et reprise de visibilité ; distinguer données déjà reçues et lecture en cours. Maintenir éventuellement les données uniquement si continuité de contexte autorisé démontrée ; sinon les retirer. Marquer une fraîcheur limitée, ne pas présenter une ancienne réponse comme actualisée.
5. **Refus/changement de compte ou de périmètre** : annuler les consommateurs obsolètes, purger les données associées et ne jamais réafficher une réponse tardive de l'ancien contexte. Un AbortController seul n'arrête pas nécessairement le serveur.
6. **Vide** : résultat vide seulement après succès compris ; état 401/403/503, panne de paramètres ou échec de licence restent des erreurs distinctes.
7. **Lent** : ne pas inventer une panne à 1 s pour gagner un indicateur de vitesse. Reprise contrôlée et messages d'attente restent distincts d'un refus de sécurité ou d'une erreur source. Aucun changement de timeout proposé dans ce lot.

Le contrat améliore la fluidité mais ne suffit pas à réduire les enrichissements globaux : les lots serveur et leurs mesures restent séparés.
