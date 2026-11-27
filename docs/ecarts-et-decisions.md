# Écarts et décisions à confirmer

Cette liste évite de transformer une divergence de code ou de documentation en
règle métier sans accord. Elle compare les anciens textes déplacés à l’état du
code observé le 4 novembre 2026.

| Sujet | État observé dans le code | Écart / décision requise |
|---|---|---|
| Onglets Compétitions | La fiche contient neuf onglets, dont Distinctions; « Intervenants » est le libellé courant. | Plusieurs anciens textes annoncent sept ou huit onglets. Garder neuf comme état d’interface tant qu’il n’est pas modifié. |
| Groupes de phase `MPH099` | La création de groupes, affectations et matchs refuse un groupe hors de `MPH001`. | Les anciens textes décrivent parfois le groupe comme facultatif en mode Autre. Décider si le code ou la règle métier doit changer. |
| Discipline d’équipe | Les engagements lisent `EQUIPES.id_discipline` et vérifient la discipline si elle est renseignée. Le service de mutation territoriale d’équipe ne permet pas de renseigner ce champ. | Vérifier les en-têtes et données réelles; définir si la discipline doit être obligatoire, nullable ou dérivée. |
| Champs de ligue | Le service accepte notamment `année_creation` et `date_affiliation_ligue`; les mappings/cahiers historiques décrivent `date_creation` et `date_reconnaissance`. La clé API accentuée `année_creation` est normalisée pour rechercher l’en-tête, mais l’adaptateur utilise ensuite la clé normalisée pour lire l’objet des valeurs : sa persistance doit être vérifiée. | Choisir le schéma canonique, puis harmoniser formulaire, service, adaptateur, classeur et documentation. Ajouter un test d’écriture de ce champ. |
| Statut de nouvelle licence d’athlète | La commande valide le statut fourni, mais écrit `STL001` dans chaque nouvelle ligne. | Confirmer si une création doit toujours être active et supprimer le champ trompeur, ou persister le statut choisi. |
| Affiliation pour licence d’athlète | Le service exige une affiliation existante et des références cohérentes, mais n’impose pas son statut ni ses dates. | La règle métier « affiliation active » des anciens textes n’est pas implémentée dans ce point de contrôle. Confirmer l’admissibilité voulue. |
| Statut admissible pour validité de licence en compétition | Le calcul accepte `STL001`, `STL002`, `ACTIVE` et `EXPIREE`. | Confirmer expressément si une licence au statut expiré peut compter comme valide pendant une compétition. |
| Résultats des équipes nationales | Le service de données historique retourne une liste vide pour les résultats; le tableau de bord principal peut enrichir des résultats du bloc Compétitions. | Définir la source canonique et le niveau de support attendu avant d’annoncer des résultats nationaux persistés. |
| Activités et Documents | Services, écrans et routes sont présents; aucun test dédié portant ces noms n’a été repéré. | Obtenir une validation fonctionnelle et ajouter une couverture de tests appropriée avant de figer ces règles métier. |
| Droits | Les accès s’appuient sur `AUT-ADM` et `AUT-SPT`; `AUT-COM` existe mais aucune route dédiée n’a été identifiée dans la politique. | Confirmer si `AUT-COM` doit protéger un périmètre absent, ou s’il est historique. |
| Authenticité de l’état | La passe n’a pas interrogé les classeurs ni vérifié le déploiement. Des modifications locales préexistaient. | Relire ces guides contre un commit/release validé et les classeurs réels avant toute migration ou procédure opératoire. |
| Suite de tests (4 novembre 2026) | 308/311 tests passent; trois assertions échouent sur les attentes de fiches Ligue et de rafraîchissement d’équipes. | Décider le contrat attendu puis aligner code et tests; voir [Exploitation et qualité](./exploitation-et-qualite.md). |

## Processus conseillé pour lever un écart

1. Identifier la source métier responsable de la décision.
2. Faire confirmer la règle souhaitée, les exceptions et les données historiques.
3. Choisir le comportement d’écriture et de lecture attendu.
4. Modifier code, tests et schéma si nécessaire; ne pas corriger la documentation
   seule pour masquer un défaut d’implémentation.
5. Mettre à jour le guide concerné et déplacer le point de cette table vers un
   historique de décision si sa résolution doit rester traçable.

## Écarts hérités

Les fichiers sous [archive](./archive/README.md) n’ont pas été réécrits pendant
leur déplacement. Leurs liens relatifs entre documents sont conservés autant
que possible; les termes « livré », « vérifié » ou les chiffres datés qu’ils
contiennent ne prouvent pas l’état courant.

## Décision licence athlète — 26 novembre 2026

Décision du porteur : **bloquer une deuxième licence pour la même saison**,
y compris si la licence existante est liée à une affiliation désormais terminée.
Ne pas créer une nouvelle période dans la même saison, ni réaffecter l'ancienne
ligne. Identité, affiliation et licence restent des opérations distinctes.
Le [rapport dédié](./reprise-febaco-2026-11-24/licence-action-fiche-athlete.md)
décrit l'implémentation locale, sa validation et les limites non publiées.
