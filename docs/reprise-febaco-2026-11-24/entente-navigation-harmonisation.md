# Fiche Entente, navigation et modules en préparation

## Périmètre confirmé

Le porteur a précisé que les changements de fiche concernent **uniquement Entente**, et non Athlète, Ligue ou Club. La disposition Observations demandée précédemment dans la fiche Ligue est conservée. Référence FEVOCO en lecture seule : `2c437e30b21faf793f018b1084b1eaf644e9341f`, composants `ententes/entente-detail.tsx`, `dashboard/sidebar.tsx`, `dashboard/coming-soon-page.tsx`, `lib/navigation.ts` et `lib/module-availability.ts`.

FEBACO : `main`, `47f8f00e74e4401cc1e41a275d87dbdf76f46966`, avec les modifications locales préexistantes. Copies des fichiers avant ce lot sous `.next/cache/navigation-entente-delivery/baseline`. Aucun reset/clean, aucune modification FEVOCO, aucun commit, push ou déploiement.

## Fiche Entente

- ID affiché retiré de la fiche Entente ; ligue parente rétablie dans le bandeau supérieur à la demande suivante du porteur. Les identifiants et relations persistent dans les contrats, les liens et les formulaires ; aucune donnée effacée.
- Icône Shield pour Informations générales et Clubs liés, conformément à FEVOCO. Les icônes Responsables/contacts et Équipes restent adaptées à leur fonction.
- Trois KPI côte à côte sur ordinateur : Clubs liés, Équipes liées, Athlètes liés ; empilés sur mobile.
- Nouveau compteur réel côté API de fiche : chemin Entente → Clubs → Équipes → ATHLETE_AFFILIATIONS → ATHLETES. Personnes distinctes, zéros initiaux préservés, affiliations SAF001 effectives au jour civil Africa/Kinshasa, sans compter les affiliations futures ou terminées. Plusieurs affiliations d'une personne ne la comptent qu'une fois. Les acteurs inexistants sont exclus ; une référence d'identité ambiguë ou une source invalide rend le KPI indisponible.
- Lectures nouvelles limitées à la fiche Entente, après contrôle de sa cible : affiliations A:G, puis identifiants d'athlètes A:A seulement si nécessaire. Pas de chargement de profils personnels pour compter. La colonne A est attendue avec l'en-tête `id_athlete` ; un autre en-tête non vide provoque un état indisponible. Le schéma distant effectif n'a pas été relu pendant ce lot.
- Une erreur ne devient pas un faux zéro : affichage « — » et « Données momentanément indisponibles ». Aucun nouveau cache persistant, aucune écriture Sheets/Drive.

## Navigation et indisponibilité

Ordre FEVOCO repris : Tableau de bord → Structure territoriale → Acteurs → Licences → Compétitions → Équipes nationales → Administration → Paramètres. Dans Acteurs, Médecins précède Officiels. Accents corrigés, icône Calendar des Activités alignée ; URL et identité basketball FEBACO conservées. Paramètres est une entrée indépendante, comme dans la référence.

Les modules Compétitions, Équipes nationales, Activités, Documents et Paramètres sont temporairement en préparation, conformément aux blocs demandés et à la référence. Les liens de navigation deviennent explicitement indisponibles, avec focus visible, libellé accessible et absence de préchargement. Les accès directs autorisés sont réécrits vers un écran « Module en préparation / Bientôt disponible », adapté à FEBACO.

L'indisponibilité ne se limite pas au menu :

- Pages de listes et détails, anciens alias Compétitions et Équipes nationales inclus ; la réécriture empêche le montage des anciens écrans.
- API dédiées de lecture et mutation : 503 avec code `MODULE_INDISPONIBLE`, avant tout handler métier. Sessions, origine, activation et autorisations existantes restent vérifiées en amont ; une absence de droits reste un refus 401/403.
- Garde commune également protégée pour un appel direct de handler sans proxy.
- Dashboard : arrêt des lectures logiques des quatre blocs Compétitions, Équipes nationales, Activités et Documents. Indicateurs remplacés par « Bientôt disponible », sans présenter de zéro fictif. Pas de chargement administratif de périmètre supplémentaire pendant ces parcours.
- Conserver les données, historiques, sources applicatives des modules et référentiels partagés. Identification, affiliations, licences, authentification, habilitations et lecture interne de la saison courante restent disponibles. L'interface/API Paramètres est en préparation comme FEVOCO, mais le lecteur interne de saison nécessaire aux licences n'est pas désactivé.

Configuration de cette phase : `lib/module-availability.ts` (chemins de modules et blocs du dashboard). Retour arrière possible par le patch du seul lot, après contrôle ; aucune migration de données à inverser. Une future réactivation doit coordonner les chemins indisponibles et la liste des blocs du dashboard dans ce fichier, puis requalifier les droits et consommateurs.

## Vérifications

**41 tests ciblés réussis**, avec adaptateurs simulés : KPI et ses erreurs, doublons et zéros, absence de lectures de blocs indisponibles, proxy et garde réels, session absente/révoquée, droits insuffisants, refus des mutations et absence d'exécution des handlers, non-régression territoriale et sécurité. Commande : `tsx --test --test-concurrency=1` sur `entente-navigation`, `territorial-profile`, `territorial-read-api`, `ligue-athlete-indicator`, `auth/guard`, `auth/security`, `dashboard-data`, `dashboard-affiliations`, `dashboard-actor-completion` sous `tests/` (suffixe `.test.ts`).

Un test existant attendait neuf lectures de classeurs au dashboard. Il a échoué après notre changement puis été adapté explicitement aux cinq blocs conservés ; son assertion d'unicité des appels et ses contrôles affiliations/licences sont conservés. Cet échec n'est pas présenté comme préexistant.

Typage et lint déclaré réussis (`lint` appelle `tsc --noEmit`). Build complet `npm.cmd run build -- --webpack` réussi, TypeScript et génération des 50 pages compris. Comme lors du lot Acteurs, les réponses de téléchargement Google Fonts sont simulées avec les vrais fichiers Geist/Geist Mono locaux via `NEXT_FONT_GOOGLE_MOCKED_RESPONSES` limité au processus de build ; aucune modification de configuration ou dépendance. Le téléchargement normal reste non vérifié. Aucun artefact hors ligne publié.

Recette `node scripts/verify-entente-navigation-ui.cjs` : **9 scénarios réussis**, aucune erreur JavaScript. Composants FEBACO réels avec API de fiche simulée, CSS du build final et fonte locale ; références Entente et Sidebar FEVOCO rendues sur fixtures avec navigation simulée. Contrôles : fiche 1440×1000 et 390×844, absence d'ID affiché et de ligue parente, icône Shield, compteur raccordé à la réponse, erreur explicite du compteur, ordre de navigation, liens indisponibles accessibles au clavier en mode réduit, cinq écrans d'attente sans appel métier. Pas de certification du shell authentifié FEVOCO ni de production.

[Résultats](entente-navigation-preuves/resultats.json), [fiche Entente](entente-navigation-preuves/entente-desktop.png), [fiche mobile](entente-navigation-preuves/entente-mobile.png), [navigation](entente-navigation-preuves/navigation-desktop.png), [module en préparation](entente-navigation-preuves/coming-soon-competitions.png). Captures revues, uniquement données synthétiques. Les contrôles lourds ont été exécutés successivement, sans navigateur pendant le build.

Diff du lot actualisé : [patch](entente-navigation-lot.patch), [fichiers](entente-navigation-fichiers.txt), [statistiques](entente-navigation-diff-stat.txt) — **14 fichiers, 243 insertions, 40 suppressions**, hors cette note et captures. Patch calculé contre les copies de début de cette mission, en préservant les changements locaux antérieurs. Contrôle inverse `git apply --reverse --check --ignore-whitespace` exécuté sans appliquer le retour arrière ; ne pas employer reset/clean.

Limites : pas de compte réel testé, pas de validation de transport Google, pas de mutation de données réelles, pas de vérification de production. Les appels externes, CPU Vercel, attente réseau et économies de facturation ne sont pas mesurés. Les suppressions de lectures décrites sont des changements de code et des vérifications sur adaptateurs locaux.

## Clôture

Complément de non-régression : **46 tests réussis**, sur `athletes-current-season-api`, `athletes-id-api`, `coachs-list-licences`, `arbitres-list-licences`, `medecins-list-licences`, `officiels-list-licences`, `affiliations`, `licences`, `actor-licences` (fichiers `tests/*.test.ts`, exécution séquentielle). Avec les 41 précédents : **87 tests distincts réussis**.

`node scripts/verify-login-ui.cjs` : **11 scénarios réussis**, aucune erreur JavaScript sur le build final ; toutes les tentatives simulées, aucune connexion réelle revendiquée. Serveurs et navigateurs de recette arrêtés. Sources applicatives du login inchangées. Statut FEVOCO final identique aux trois entrées préexistantes ; SHA FEBACO inchangé. `git diff --check` et contrôle inverse du patch réussis.

Lot développé et vérifié localement dans ces limites, **non publié**, non éprouvé en usage réel. Aucune donnée, feuille ou histoire métier modifiée, aucun commit/push/déploiement.

## Ajustement suivant de la fiche Entente

Ligue rétablie dans le bandeau supérieur ; libellé Pseudo avec lecture de `pseudo_entente` et compatibilité `sigle_entente`. Le second bloc devient « Coordonnées et contact », icône ShieldCheck, avec les cinq champs du modèle FEVOCO : Téléphone, E-mail, Date de création, Date de reconnaissance, Observations. Ces champs sont déplacés depuis les informations générales ; les données et contrats ne changent pas. Le bloc Responsables/contacts des autres fiches est conservé.

Typage réussi et 9 scénarios visuels réexécutés avec succès : l'ancienne assertion d'absence de ligue a été remplacée par la présence de la ligue dans le bandeau, avec contrôle de Pseudo et des champs de coordonnées. Captures actualisées. Le build décrit plus haut précède cet ajustement de présentation ; il n'a pas été relancé pour cette retouche. Aucun commit, déploiement ou changement de classeur.
