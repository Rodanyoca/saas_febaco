# Pages juridiques FEBACO — note interne de validation

**Rédaction du 29 novembre 2026. Version de travail intégrée localement, non publiée.** Base : `3ee3d3670503350441238f21fdfe98e9fa8a538c`, branche `livraison/febaco-harmonisation-l1-l5-20261127`, dépôt réel `C:\Projets\SNDS-RDC\data\monosport\febaco-managment`. État initial : seul `debug.log` non suivi, conservé. Aucun AGENTS applicable trouvé dans les ancêtres ni les dossiers app/components/docs concernés. Aucun autre dépôt modifié.

## Décisions fournies et maintenues

- Dénomination : **Fédération de Basketball du Congo**, sigle FEBACO ; prestataire DS Concept.
- Durée retenue : **quatre ans**. Les points de départ ci-dessous sont des modalités proposées, pas une décision historique retrouvée ni un paramétrage déjà exécuté.
- Le livrable demeure le bien de la Fédération. Le code source, le socle et les composants DS Concept ne sont pas vendus. La remise du livrable n’inclut pas automatiquement le dépôt, les sources ou les outils internes. Un éventuel transfert des sources requiert un accord distinct.
- Droit d’usage pour les besoins convenus, sans expiration nouvelle à la fin de la maintenance ; aucune redevance, limite d’utilisateurs ni suspension discrétionnaire inventée. Données/contenus confiés et droits de tiers distincts.
- Livraison, hébergement/exploitation, maintenance, assistance et évolutions distingués, sans nouvelle garantie chiffrée ni effacement d’une obligation existante.
- **Contact confirmé par le porteur pendant cette mission : `contact@febaco.cd`.** Aucune identité de délégué, adresse postale, immatriculation ou signature inventée. La délivrabilité de la boîte n’a pas été testée et aucun message n’a été envoyé.

## Corpus consulté et portée des preuves

| Source | Constat utile | Limite |
|---|---|---|
| README, docs/README et `docs/archive/CONTEXT.md` | Contexte fédération/territoires, corpus historique | README ne prouve pas qu’un module est actuellement utilisable |
| `docs/architecture-et-donnees.md`, modules Acteurs/Affiliations/Licences et Activités/Documents | Identités, coordonnées, identifiants, rattachements, périodes, médias et pièces historiques | Documents anciens confrontés au code actuel |
| `lib/actors.ts`, `lib/licences.ts`, `lib/actor-licences.ts` | Identité séparée, numéros à vie et historiques ; spécialité du professionnel de santé | Aucune collecte de dossiers médicaux de patients établie ; pas d’ajout dans la politique |
| `lib/module-availability.ts` | Compétitions, équipes nationales, activités et documents indisponibles | Les textes ne promettent pas leur disponibilité ou un portail public raccordé |
| `docs/securite-et-acces.md`, proxy, garde et session | Comptes, périmètres, contrôles et cookie de huit heures | Aucun audit complet ou conformité de production déduit de ces mesures |
| `docs/livraison-2026-11-27.md`, derniers rapports performance/KPI | Livraisons techniques, limites de recette | Aucun contrat signé, PV de recette contractuel ni accord de maintenance identifié dans le corpus local consulté ; cela ne prouve pas leur absence ailleurs |
| `app/layout.tsx`, bibliothèque locale de mesure d’audience | Mesure de consultation globalement intégrée avant ce lot | Activation et paramètres réels de production, destinataires et contenu effectivement transmis non observés |
| `components/ui/sidebar.tsx`, recherche de ses consommateurs | Cookie de préférence sept jours prévu dans un composant réutilisable | Aucun montage de ce composant repéré dans les écrans actuels ; il n’est pas présenté comme une collecte effective sur tous les écrans |
| Recherche app/lib/components/hooks | Aucun usage actuel de stockage navigateur persistant pour le mot de passe trouvé ; pas de purge automatique à quatre ans repérée | Ne constitue pas un audit exhaustif des bibliothèques, de la configuration distante ou des sauvegardes |

Aucune contradiction contractuelle vérifiable n’a été retrouvée dans ce corpus. Les décisions du porteur sont traduites dans les textes, sans prétendre qu’une page web modifie un contrat signé ou prouve la chaîne de titularité du logiciel. Les droits, la version livrée, la recette, les réserves et les prestations doivent être formalisés dans les accords appropriés.

## Cadre officiel consulté

Le [Ministère de l’Économie numérique](https://economienumerique.gouv.cd/mediatheque/documents) diffuse le [Code du numérique, ordonnance-loi 23/010 du 13 mars 2023, édition octobre 2026](https://res.cloudinary.com/dnrljxeuv/image/upload/v1794726522/Code_du_Numerique_RDC_MEN_vjtquy.pdf). La [bibliothèque de l’ADN](https://adn.cd/fr/ressources/textes-legaux-et-reglementaires) référence aussi le texte ; son fichier volumineux n’a pas pu être exploité par l’outil, contrairement à l’édition ministérielle. Consultation le 29 novembre 2026.

Repères à valider avec les actes d’application et éventuelles modifications en vigueur : articles 192–196 (fondement, pertinence, durée, consentement), 208–214 (droits), 201 (hébergement national et transferts encadrés). L’article 52 impose certaines identifications aux activités qu’il vise ; l’article 288 vise l’édition d’un service de communication au public. Leur qualification pour ce service doit être confirmée. Les délais et modalités des demandes diffèrent selon leur objet : aucune promesse uniforme chiffrée ajoutée aux pages.

**Identification à compléter si applicable** : `[À COMPLÉTER — siège/adresse postale officielle, téléphone et mentions d’identification de la personne morale requises]` ; `[À CONFIRMER — qualité d’éditeur/fournisseur et responsables de publication/rédaction lorsque requis]`. Déterminer également quels prestataires doivent être identifiés au regard du rôle effectivement exercé. L’instruction d’éviter les marques commerciales ne dispense pas d’une identification légalement obligatoire ; aucun prestataire n’est fictivement désigné ni déclaré couvert par une autorisation. Ce point doit être résolu avant une publication sans réserve.

## Conservation : modalités proposées à confirmer

| Catégorie | Point de départ proposé des quatre ans | Validation / effet concret |
|---|---|---|
| Gestion du compte | Fermeture du compte | Distinguer fermeture, inactivité, blocage temporaire et révocation d’une session |
| Dossier sportif ou administratif | Fin de la relation ou clôture du dossier | Une fin de saison ou d’affiliation ne clôture pas nécessairement le dossier d’une personne encore suivie |
| Pièce d’une opération | Clôture de cette opération | Identifier l’opération, les justificatifs encore nécessaires et leurs copies |

Ces propositions sont identifiées comme soumises à validation dans le texte public de rédaction. La durée de quatre ans n’est pas requalifiée en délai courant depuis la première saisie d’un dossier encore utilisé.

- **Numéro de licence à vie** : définir la clôture de la relation et les informations minimales nécessaires au suivi du numéro ; une purge aveugle par saison ferait perdre l’unicité et le lien historique. Le numéro à vie n’autorise pas une conservation générale illimitée de toutes les coordonnées et pièces.
- **Affiliations historiques** : séparer fin d’une affiliation et clôture du dossier de gestion ; vérifier les références nécessaires aux licences et aux contrôles avant toute suppression. Aucun historique reclassé ou effacé ici.
- **Archives sportives et justificatifs** : choisir suppression, anonymisation réelle ou exception précisément justifiée ; ne pas assimiler une pseudonymisation réversible à une anonymisation. Les exceptions légales/contentieuses restent limitées aux données nécessaires, à une durée motivée et à des accès restreints.
- **Application technique** : affecter un responsable de revue, définir les événements de clôture, les copies/sauvegardes, la preuve de traitement et la gestion des demandes. Aucun mécanisme automatique à quatre ans n’est implémenté par ce lot. Les outils de migration/purge d’authentification ne constituent pas un dispositif général de conservation.
- **Traces techniques et cookies** : inventorier leurs durées effectives séparément des dossiers. Le cookie de session a une durée maximale de huit heures ; cette durée ne justifie pas de conserver un cookie quatre ans ni d’effacer toutes les traces à huit heures.

## Pratiques restant à vérifier avant publication définitive

1. Faire valider les trois événements de départ, la gestion des archives/numéros à vie et la procédure d’application de la règle de quatre ans.
2. Compléter les mentions d’identification requises après qualification juridique du service ; le contact e-mail est confirmé, mais siège, téléphone et éventuelles identifications officielles ne le sont pas.
3. Documenter le fondement de chaque finalité, l’information à la collecte directe/indirecte, les transmissions autorisées, la gestion des mineurs/représentants et la procédure de traitement des demandes. Aucun administrateur n’est réputé consentir à tous les usages pour autrui.
4. Vérifier les lieux réels d’hébergement/stockage, les transferts et garanties/conditions applicables, les rôles et accords des prestataires. Le texte n’affirme ni stockage national effectif, ni absence de transfert, ni autorisation administrative acquise.
5. Qualifier la mesure d’audience existante : pages, données, destinataires, durée et éventuels choix requis. Aucun consentement inventé ni nouveau bandeau ajouté. Le dispositif est exclu des pages juridiques par ce lot ; cela ne régularise pas automatiquement ses usages sur les autres pages.
6. Rattacher les clauses de propriété, version de référence, recette, exploitation et maintenance aux accords appropriés, sans rétroactivité ni nouvelle limitation du droit d’usage.

La note et les pages ne valent ni régularisation de tous les traitements, ni transfert de droits, ni contrat, ni preuve d’autorisation d’un fournisseur, ni attestation de conformité juridique complète. Les pages portent un statut de rédaction à valider et une consigne de non-indexation tant que cette réserve subsiste. Aucune autorité n’est présentée comme les ayant validées.

## Intégration et vérifications

Routes existantes remplacées : `/confidentialite` et `/conditions-utilisation`. Texte statique commun dans `lib/legal-content.ts`, rendu dans `components/legal/legal-page.tsx`. Liens login existants conservés ; aucun changement de formulaire ou case d’acceptation. Logo FEBACO existant, navigation par sommaire, retour connexion et contact mail.

`proxy.ts` n’est pas modifié : ses exceptions GET/HEAD sont avant la résolution de session, des droits et du périmètre. Les tests exécutent le vrai proxy avec sources indisponibles qui lèveraient une erreur si appelées, sans session ou avec cookie invalide ; aucun de ces appels n’a lieu. Les accès privés restent protégés.

`components/site-analytics.tsx` remplace le montage global direct dans `app/layout.tsx` : pas de montage sur les routes juridiques, et filtrage des événements visant ces routes. Les liens de ces pages désactivent le préchargement des destinations. Aucun service métier, fichier d’environnement, dépendance ou style global modifié.

## Résultats finaux de validation locale

- **15 tests réussis** : quatre scénarios dans `tests/legal-pages.test.ts`, neuf scénarios de messages de connexion et deux scénarios de garde existants. Le proxy réel laisse passer GET/HEAD sans consulter les sources, même avec cookie invalide ; les routes privées restent protégées. La mesure d’audience n’est pas montée sur les routes juridiques et son filtre refuse les événements visant ces pages.
- `npm run typecheck`, puis `npm run lint` (alias du typage) réussis. `corepack pnpm@10.28.0 run build` réussi, code 0 ; les deux pages sont pré-générées statiquement. Le build peut télécharger les polices existantes pendant sa compilation : cela ne constitue pas un appel externe lors de l’affichage des textes.
- `node scripts/verify-legal-pages-ui.cjs` : **12 contrôles réussis**, serveur Next de production local réel, consultation anonyme uniquement. GET/HEAD 200 sans redirection ni nouveau cookie ; largeurs 1440/390/320 px, titres/date/contact, navigation du sommaire, focus visible, liens depuis login et retour, absence de débordement horizontal. Aucune erreur JavaScript et aucune requête métier, télémétrique ou vers un domaine tiers déclenchée sur les pages juridiques. Les tentatives de mesure préexistantes de la page login ont été bloquées pendant cette recette.
- Captures des deux pages aux trois largeurs dans `preuves/`, inspectées visuellement. `validation.json`, `build-result.json` et `preservation.json` conservent les résultats, le SHA de base et les empreintes des sources.
- `node --check scripts/verify-legal-pages-ui.cjs` et `git diff --check` réussis. Contrôle de préservation : formulaire et styles login, proxy, authentification, services métier, optimisations CPU, dépendances et styles globaux inchangés. Le seul changement du layout racine remplace le montage direct de la mesure d’audience par son composant d’exclusion.

Fichiers applicatifs : `app/confidentialite/page.tsx`, `app/conditions-utilisation/page.tsx`, `app/layout.tsx`, `lib/legal-content.ts`, `components/legal/legal-page.tsx`, `components/site-analytics.tsx`. Test et recette : `tests/legal-pages.test.ts`, `scripts/verify-legal-pages-ui.cjs`. Documentation : présente note et `preuves/`.

Ces vérifications n’ont testé ni réception effective d’e-mail, ni procédure réelle d’exercice des droits, ni hébergement ou mesure d’audience de production, ni fonctionnement d’une suppression à quatre ans. Le serveur et le navigateur de recette lancés par cette mission ont été arrêtés. Aucun compte réel ni mutation métier nécessaire. Aucune écriture de données, commit, push ou déploiement. Les réserves précises avant publication sont celles de la section « Pratiques restant à vérifier » ; le contact demandé au porteur est résolu.
