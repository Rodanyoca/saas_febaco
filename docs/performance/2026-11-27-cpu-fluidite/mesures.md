> Édition révalidée le 27 novembre 2026 : sources applicatives, 37 documents de référence et scripts historiques identiques à la base mesurée. Les mesures CPU ci-dessous restent celles du 26 novembre, non relancées ni présentées comme nouvelles. Les 11 groupes de contrôles et les neuf scénarios clients ont été rejoués le 27 ; voir [actualisation](actualisation.md). Aucun correctif applicatif.

# Protocole, mesures et portée

## Définitions

| Indicateur | Définition | Ce qui n'en est pas une mesure |
|---|---|---|
| CPU actif Vercel | Calcul actif comptabilisé par la plateforme pour la population de fonctions/fenêtre choisie | Durée HTTP, session ouverte, build ou benchmark local |
| CPU processus local | Différence `process.cpuUsage`, utilisateur + système, du processus Node de diagnostic | Attente réseau ou coût global Vercel |
| Durée écoulée | `performance.now`, inclut calcul, attente, ordonnanceur et pauses observées | CPU actif, ni « réseau = durée moins CPU » |
| Lecture logique | Invocation du service/adaptateur ; un batch compte une invocation et plusieurs plages | Requête externe systématique |
| Appel externe | Requête effectivement envoyée au fournisseur | Appel de service, hit cache, demande de plage |
| Appel SDK simulé | Invocation observée du faux SDK injecté dans le vrai adaptateur | Appel Google réel ; ici aucun |
| Volume JSON | Octets UTF-8 sérialisés du résultat explicitement nommé | Taille réseau compressée, en-têtes, RSC ou média |
| Volume transféré | Octets observés sur la vraie couche réseau | Non mesuré pour Google/production dans cette étude |
| Affichage utile | Première trame de classification montrant une identité/ligne autorisée attendue | Simple apparition du cadre de page ou achèvement de toutes les options |

## Services réels, frontières fermées

`scripts/loader.cjs` transpile les vrais fichiers TypeScript en mémoire et refuse les modules externes non explicitement simulés. Les services acteurs, affiliations, licences et le handler GET Athlètes restent ceux de la composition locale. Le SDK et les dépendances d'autorisation du benchmark sont des frontières contrôlées ; la politique réelle est exécutée séparément dans les vérifications fonctionnelles.

Le benchmark mesure le **travail métier** : pas la latence de Google, la compilation à la demande, la vérification réelle d'un cookie, le proxy, la construction initiale de l'index territorial, ni la conversion complète de matrices Google en objets. Le filtre territorial réel est appliqué par l'adaptateur synthétique ; sa construction est hors chronométrage. Le handler renvoie une enveloppe `Response` simulant JSON Next, sans serveur HTTP. La sérialisation effectuée par le handler reste incluse ; parsing de contrôle, comparaison et mesure d'octets du résultat sont hors chronométrage.

## Conditions et échantillons

- Node **v24.16.0**, ICU **78.3**, Windows **10.0.26200**, x64, 12 processeurs logiques ; mémoire totale relevée 8 216 219 648 octets, libre au début 763 170 816 octets. Poste chargé, non isolé ; `loadavg` Windows à zéro n'atteste pas de repos. Ne pas transformer cette série en SLA.
- Jeu déterministe généré avant mesure : 128 ou 1 024 athlètes, trois affiliations et trois licences par personne, 16 clubs, quatre ententes, deux ligues, sexes et saisons explicites. Jour source figé : 26/11/2026 Kinshasa. Aucun enregistrement réel lu pour calibrer ces tailles.
- Sources transpillées hors chronométrage, équivalence préalable, deux échauffements supplémentaires, **neuf passages** par scénario/variante. Trois appels par lot à 128, un à 1 024. Statistiques par appel : médiane, quartiles, minimum/maximum. Tous les échantillons sont conservés.
- Prototypes uniquement dans le chargeur de diagnostic : ajout d'un filtre individuel avant mapper des licences/affiliations et avant le comptage global de l'admissibilité. Les filtres et validations finaux restent présents. Neuf paires à ordre alterné, mêmes données, répétitions et réponses strictement égales.
- Équivalence fonctionnelle : cinq variantes (normal, aucune licence, aucune affiliation, parent manquant, doublons/égalité de noms), trois scopes, deux ID (connu/inconnu), trois fonctions = **90 comparaisons**. C'est une couverture définie, pas une preuve sur toutes les données ou les passages de minuit.
- Une opération lourde à la fois ; pas de build, navigateur ou second benchmark lancé par cette étude pendant la série CPU. Outils documentaires légers et autres programmes du poste non contrôlés.

Résultats complets : [benchmark.json](mesures/benchmark.json) et [table de 26 lignes](mesures/benchmark-table.md). La suite comprend 18 cas courants et huit variantes prototype, chacun avec neuf échantillons. Les fichiers des premiers passages navigateur, y compris observation moins précise des sections, sont conservés à part ; aucun résultat défavorable n'est effacé.

## Résultats saillants à 1 024 / 3 072

| Chemin | CPU courant médian ms | Durée courante médiane ms [Q1–Q3] | Durée prototype ms [Q1–Q3] | Lectures logiques courant / prototype |
|---|---:|---:|---:|---:|
| Liste fédérale, handler | 46 | 45,23 [37,36–50,17] | Non préparé | 4 / — |
| Liste territoriale, handler | 16 | 18,88 [17,47–19,86] | Non préparé | 4 / — |
| Détail connu, handler | Quantifié à 0 | 0,68 [0,62–0,70] | Optimisation déjà intégrée | 2 / — |
| Historique licence connu, service complet | 578 | 626,17 [560,59–659,59] | 2,56 [2,20–2,68] | 10 / 10 |
| Historique licence inconnu | 640 | 658,53 [634,47–713,69] | 1,23 [1,17–1,55] | 10 / 10 |
| Affiliations individuelles | 16 | 14,75 [13,96–19,15] | 0,49 [0,47–0,50] | 7 / 7 |
| Admissibilité individuelle | 2 031 | 2 154,37 [1 798,11–2 404,74] | 6,20 [4,94–9,44] | 10 / 10 |
| Synthèse par club | 1 374 | 1 386,36 [1 244,60–1 546,55] | Non préparé | 10 / — |

Les zéros CPU des courts traitements/prototypes reflètent la résolution pratique/quantification Windows ; ils ne prouvent pas un CPU nul et ne justifient aucun pourcentage « 100 % économisé ». Durée continue et compteurs structurels sont plus informatifs à cette échelle. Les durées et CPU fluctuent ; tous les maxima et valeurs défavorables restent dans le JSON. Aucun agrégateur optimisé n'a été benchmarké : son gain n'est pas annoncé comme mesuré.

## Compteurs hors chronométrage

[work-counts.json](mesures/work-counts.json) instrumente seulement le processus de diagnostic et les cellules synthétiques, sans patch applicatif :

| Fonction | Accès aux noms courant → prototype | Constructions de `Intl.DateTimeFormat` courant → prototype | Lecture(s) conservée(s) |
|---|---:|---:|---:|
| Historique licence connu | 3 072 → 3 | 3 072 → 3 | 10 |
| Affiliations individuelles | 6 144 → 6 | 0 → 0 | 7 |
| Admissibilité individuelle | 2 → 2 | 6 145 → 7 | 10 |

Ces compteurs rendent le travail évité explicite, indépendamment d'un temps machine favorable. Ils ne mesurent pas les cellules effectivement transférées par Google. Une autre piste est un formateur temporel réutilisé et un jour unique par réponse, à tester séparément ; aucun cache persistant de date/décision n'est proposé.

## Volumes : ne pas confondre service et réponse HTTP

- Handler liste fédérale : **1 018 842 octets** de JSON synthétique ; territoriale **508 315** ; individuel connu **921**, inconnu **15**. Ce ne sont pas des octets transférés ou compressés mesurés.
- `listAthleteLicences` individuel renvoie un objet de service de **8 293 octets**, références et synthèses incluses. Le handler `/api/athlete-licences` n'en conserve que `{licences: …}` : **1 902 octets** dans cette fixture. Le coût de construction des champs jetés existe, mais il serait faux d'affirmer qu'ils sont tous envoyés à ce navigateur.
- Synthèse club : **7 246 octets** de retour agrégé pour 1 024 acteurs / 3 072 licences ; les DTO individuels utilisés pour la calculer ne sont pas présents dans cette réponse.
- Les prototypes de filtrage conservent exactement les octets du résultat initial ; ils économisent des transformations, pas la lecture distante ni le contrat de réponse.

## Navigateur : chronologie, pas benchmark de vitesse des applications

[results.json](mesures/browser/results.json) décrit neuf scénarios fonctionnels et leurs traces. Le verdict cible de non-duplication est enregistré comme **échec attendu** de la mission d'étude, après collecte réussie des scénarios. `node …/browser.cjs --assert-direct` termine donc en code 1 avec `REFRESH_DUPLIQUE` tant que le correctif applicatif n'est pas réalisé.

Mesures : navigation du harnais → changements visibles, nombre de fetch, initiateurs CDP, épisodes principal/secondaires, remasquages. Les temps jusqu'à l'identité, licences et stabilité de classification sont conservés par scénario. La réponse `fetch-response` désigne la réponse fetch, pas un horodatage séparé de fin de parsing JSON ; cette étape reste localisée par le code. Aucun percentile de production, CLS complet ou profil React exhaustif.

La synthèse n'utilise pas la classification « identité athlète visible » : ses `firstUsefulMs` sont `null`, pas zéro. Son succès et son appel unique sont vérifiés par le scénario. Le remontage est un scénario React contrôlé, pas une reproduction du Router Cache réel. La comparaison FEVOCO ne comprend pas son SSR : ne pas comparer les millisecondes brutes comme un gain de plateforme.

## Validation et résultats défavorables

- `checks.cjs` : **11 groupes réussis**, dont 90 équivalences, scope réel, résolution/signature de session synthétique, refus sans session/droits, panne de droits, cache, dashboard et mutation mémoire.
- `benchmark.cjs` : code 0, 26 séries de neuf échantillons ; CPU trop court pour être résolu sur plusieurs variantes, limite conservée.
- `count-work.cjs` : code 0, compteurs structurels séparés, pas utilisés comme temps.
- `browser.cjs --assert-direct` : neuf scénarios collectés, aucune erreur JavaScript, puis **code 1 attendu** sur le contrat cible. Pas de correctif appliqué pour le rendre vert artificiellement.
- Premiers essais de script : accolade manquante dans un objet du harnais puis frontière SDK non simulée du test de garde ; corrigées uniquement dans les scripts de diagnostic. Le refus du module `googleapis` a empêché toute I/O non prévue. Il ne s'agissait pas d'erreurs de l'application.
- Pas de suite globale, build, installation de dépendance ni authentification de production. Les tests préexistants des rapports ne sont pas comptés comme tests exécutés dans cette mission.

## Reproduction

Depuis FEBACO, successivement, sans autre opération lourde :

```powershell
node docs/performance/2026-11-27-cpu-fluidite/scripts/bases.cjs before
node docs/performance/2026-11-27-cpu-fluidite/scripts/documents.cjs
node --max-old-space-size=768 docs/performance/2026-11-27-cpu-fluidite/scripts/checks.cjs
node --max-old-space-size=768 docs/performance/2026-11-27-cpu-fluidite/scripts/benchmark.cjs
node --max-old-space-size=768 docs/performance/2026-11-27-cpu-fluidite/scripts/count-work.cjs
node --max-old-space-size=1024 docs/performance/2026-11-27-cpu-fluidite/scripts/browser.cjs --assert-direct
node docs/performance/2026-11-27-cpu-fluidite/scripts/bases.cjs after
```

Ces commandes écrivent leurs propres preuves ; conserver les preuves initiales avant une nouvelle campagne dans un dossier frère, sans écraser une série à comparer. Le navigateur utilise le paquet Playwright déjà installé dans FEVOCO en lecture seule et un helper FEBACO existant. Aucun téléchargement nécessaire. La taille des fixtures et les constantes sont dans `fixtures.cjs`, les transformations expérimentales dans `services.cjs` ; ni patch sur disque de l'application ni remplacement de dépendance.
