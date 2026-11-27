# Interfaces Athlètes — harmonisation FEVOCO

Précision métier confirmée après ce lot : identité, affiliation et licence sont trois actions indépendantes. La création d'athlète reste limitée à la feuille acteur ; aucune inscription coordonnée automatique n'est prévue. La [décision en vigueur](../modules/acteurs-affiliations-licences.md) remplace la cible historique du rapport d'orchestration.

Base FEBACO `main`, SHA `47f8f00e74e4401cc1e41a275d87dbdf76f46966`, évolutions locales précédentes conservées. Référence locale FEVOCO en lecture seule : `2c437e30b21faf793f018b1084b1eaf644e9341f`. README, documentation Acteurs/affiliations/licences, rapport Acteurs précédent et sources actuelles relus. Aucun AGENTS applicable FEBACO trouvé lors des lots précédents ; les instructions FEVOCO ne remplacent pas le périmètre autorisé. Copies ciblées avant modification sous `.next/cache/athlete-ui-delivery`.

## Matrice avant implémentation

| Interface | Référence FEVOCO | État FEBACO | Adaptation retenue |
|---|---|---|---|
| Liste | Licence, Avatar, Nom complet, Sexe/âge, ID national, ID FIVB, Statut, action Voir ; recherche/filtres et pagination | Colonnes correspondantes déjà présentes, FIBA et tri de licences supplémentaires | Conserver les comportements utiles, corriger libellé âge, compléter le filtre Autre si présent ; pas de copie FIVB |
| Synthèse fiche | Avatar compact, nom majuscule, statut, ID, club actuel, licence active, première affiliation | Grande photo seule, sans synthèse de rattachement | Reprendre la composition compacte ; dédupliquer les équipes d'un même club, ne pas inventer de parent |
| Informations | Groupes plats identité, coordonnées, identifiants, observations | Cartes sous onglet Général ; observation fictive « Aucune remarque enregistrée » ; tout sexe autre que M devient féminin | Reprendre les groupes FEVOCO, données réelles et états non renseignés, conserver ID FIBA et catégorie d'âge FEBACO |
| Historiques | Affiliations et licences visibles sous la fiche | Onglets avec chargement à la demande | Sections visibles, une lecture ciblée par historique ; réutiliser la lecture affiliations pour alimenter la synthèse ; pas de double chargement |
| Création/modification | Panneau latéral, formulaire d'identité ; création coordonnée propre FEVOCO | Panneau latéral commun déjà harmonisé ; contrat d'identité stable | Ajustements limités aux libellés Athlète (ID national, ID FIBA, e-mail) ; préserver passeport et tous les champs existants, génération serveur et contrôles |
| Licence | Numéro actif, règles FEVOCO | Numéro FEBACO à vie ; saisons et statuts distincts | Synthèse « Numéro de licence » issue de l'historique : numéro unique ou ambiguïté explicite, sans prétendre confirmer la saison courante ni choisir un nouveau numéro |
| Actions | Modifier et supprimer | Modifier et photo ; pas de suppression générale autorisée | Conserver actions FEBACO, aucune nouvelle suppression ni inscription coordonnée |
| Charge et erreurs | Lectures ciblées dans les historiques | Filtre individuel déjà présent dans `/api/athletes?id=…`, licence à la demande | Garder URL ciblée, annulation des lectures, erreurs distinctes du vide ; différer les options d'écriture des affiliations jusqu'à ouverture du formulaire |

Preuves : FEVOCO `components/athletes/{athletes-client,athletes-table,athlete-detail,athlete-form-dialog}.tsx`, `components/actors/actor-table.tsx` ; FEBACO pages `app/dashboard/athletes`, `components/dashboard/{actor-editor,affiliations-panel}.tsx`, `lib/actors.ts`, `lib/licences.ts`. Code local développé, sans preuve de production.

## Plan et critères

1. Isoler les calculs de présentation (dates, sexe, rattachement courant, numéro à vie), avec fixtures : zéros initiaux, affiliations multiples au même club, clubs distincts, dates invalides, erreurs et numéros divergents.
2. Reprendre la fiche compacte et les historiques sans modifier les mutations ; callback optionnel d'état du panneau affiliations, aucun second lecteur pour la synthèse.
3. Ajuster liste et labels du formulaire uniquement pour les athlètes ; préserver les autres familles et les contrats JSON.
4. Tests ciblés, typage, recette ordinateur/mobile/clavier sur API simulées, build séquentiel. Aucun compte réel, aucune écriture Sheets/Drive, aucun commit/push/déploiement.

## Réalisation

**Développé** : synthèse compacte à avatar réduit, nom en majuscules, statut et ID ; groupes plats d'identité, coordonnées, identifiants et observations ; deux historiques visibles sans onglets. Les données d'observations remplacent le texte fictif. Sexe Autre, absence et féminin sont distingués. La catégorie d'âge FEBACO reste visible. L'ID international reste FIBA, jamais FIVB.

La synthèse du club utilise les affiliations effectives SAF001 à la date de Kinshasa et leurs clés de club déjà résolues par le service. Deux équipes d'un même club ne créent pas deux clubs ; plusieurs clubs, un parent introuvable, une période invalide ou une lecture échouée restent explicites. La première affiliation correspond à la première date de début connue de l'historique ; une date invalide empêche d'affirmer ce minimum. Aucune nouvelle règle de transfert n'est appliquée.

La synthèse « Numéro de licence » montre le numéro unique issu des périodes historiques de cette personne. Plusieurs numéros deviennent « Numéros à vérifier » ; aucun choix arbitraire, correction ou nouvelle attribution. Ce champ **ne signifie pas** licence active ni licence de la saison courante. La liste conserve le résolveur de saison courante existant et ses erreurs : aucune règle FEVOCO de calendrier, d'activation ou de changement de numéro n'est copiée.

Liste : colonnes et ordre FEVOCO conservés avec FIBA ; intitulé « Sexe / âge », filtres Masculin/Féminin et Autre seulement si présent ; recherche, tri par nom/numéro, pagination et cartes mobiles existants conservés. Création et modification restent dans le panneau latéral 2xl, avec libellés Athlète, ID national, ID FIBA et Adresse e-mail. Passeport, informations stables, dates, champs JSON et générations d'identifiants sont inchangés. Les autres familles gardent leurs libellés.

Photo, modification et historique restent disponibles selon les droits FEBACO. Aucune suppression nouvelle, inscription coordonnée ni mutation de licence n'est ajoutée. Les gardes serveur, sessions, fraîcheur de sécurité et périmètres ne sont pas modifiés. La visibilité des commandes n'est pas considérée comme une autorisation serveur.

### Contrats et charge

Aucun endpoint, schéma de feuille ni contrat d'écriture changé. `Athlete` déclare maintenant les observations déjà retournées par le mapper. Le panneau partagé d'affiliations possède trois props optionnelles (`onRead`, `deferReferences`, `canEdit`) utilisées par cette fiche ; par défaut les autres familles gardent le chargement de leurs options à l'ouverture de la page. Les lectures sont annulables et les options indisponibles bloquent l'enregistrement avec réessai. Le callback publie chargement/erreur/succès : une erreur n'est pas une liste vide.

Sur cette fiche, les options d'écriture sont différées jusqu'à ouverture d'un panneau d'affiliation et les droits UI déjà obtenus sont réutilisés. La synthèse n'ajoute aucun second appel aux affiliations. Historique licences et affiliations sont désormais lus à l'affichage pour alimenter les sections et la synthèse : c'est un changement volontaire par rapport aux anciens onglets différés. Les deux URL restent bornées à l'athlète, mais les services existants peuvent lire des feuilles plus larges en interne ; ce lot n'introduit pas de cache global ni de refonte de ces lecteurs. Les appels du navigateur, les lectures logiques, les appels Google physiques et le CPU Vercel sont distincts ; aucun gain chiffré revendiqué.

Référence FEVOCO : `athlete-transfers-panel.tsx` porte une modification locale préexistante, consultée comme partie de la référence actuelle ; le SHA ne suffit donc pas à décrire ce fichier. Il est resté inchangé. Aucun état de production n'a été vérifié.

## Vérifications réellement exécutées

- **89 tests réussis** : présentation de fiche, acteurs et écritures simulées, affiliations, API Athlètes/saison courante, licences FEBACO, gardes et sécurité. Zéros initiaux, identités distinctes des licences, périodes multiples, doublons, parents manquants, sexes absent/Autre, calendrier Kinshasa, droits et erreurs couverts sur fixtures.
- `npm.cmd run typecheck` réussi ; `lint` est un alias de cette commande, aucun ESLint indépendant configuré.
- `npm.cmd run build -- --webpack` : **réussi sur les sources finales**, compilation, TypeScript Next.js, génération de 50 pages et traces terminés. Exécution seule avec `NODE_OPTIONS=--max-old-space-size=2048` limité au processus et `NEXT_FONT_GOOGLE_MOCKED_RESPONSES` vers les polices locales existantes. Aucun fichier de configuration modifié ; le téléchargement standard de Google Fonts par le réseau n'est pas vérifié.
- `node scripts/verify-athlete-interfaces-ui.cjs` : **12 scénarios réussis**, sans erreur JavaScript. Comparaison de la liste et fiche FEBACO aux vrais composants FEVOCO à 1440, 768 et 390 px ; création et édition, valeurs initiales, labels FIBA/e-mail, fermeture Escape et retour du focus, pagination/recherche locales, lecture seule, erreurs de licences/affiliations et report de chargement des options. Toutes les API sont interceptées, aucune mutation pendant cette recette. Captures : [athlete-interfaces-preuves](athlete-interfaces-preuves/). Rendu mobile relu. Aucun débordement du document ; tableaux avec défilement interne comme dans la référence.
- `node scripts/verify-actors-ui.cjs` : **32 scénarios réussis**, aucune erreur JavaScript ; six familles, formulaires partagés, reprise après erreur, focus, validation et double soumission sur adaptateurs simulés. L'ancien scénario d'onglet licence différé est remplacé explicitement par un contrôle d'un seul chargement ciblé de l'historique.
- `git diff --check` réussi ; inverse du patch vérifié à blanc, sans l'appliquer. Relecture des hooks, imports de types, annonces d'erreurs, absence de données fictives et de double lecteur affiliations.

Les premiers essais de la comparaison ont signalé des champs d'avatar manquants dans les fixtures FEVOCO ; ils ont été complétés sans modifier FEVOCO. Les 12 scénarios finaux ont réussi.

Non vérifié : session réelle, sauvegarde d'identité réelle, téléversement Drive réel, données des classeurs et production. Aucun besoin de modification de classeur établi ni modification effectuée. L'inscription coordonnée reste un lot métier séparé, déjà étudié ; la règle du numéro FEBACO à vie est conservée. **Non publié**, aucun commit/push/déploiement.

## Fichiers et retour arrière du seul lot

[Patch isolé](athletes-interfaces-lot.patch), [liste des fichiers](athletes-interfaces-fichiers.txt), [statistiques](athletes-interfaces-diff-stat.txt), relatifs aux copies locales du début de ce lot. Ils excluent les changements précédents Login, territoire, Club et dashboard. La déclaration `Athlete` ajoutée dans `lib/models.ts` ne remplace pas les ajouts Club précédents.

Si un retour est décidé, vérifier d'abord `git apply --reverse --check --ignore-whitespace docs/reprise-febaco-2026-11-24/athletes-interfaces-lot.patch`, tenir compte des évolutions ultérieures puis seulement inverser ce patch. Aucun reset ni retour arrière exécuté. La documentation et les captures peuvent être conservées comme trace.
