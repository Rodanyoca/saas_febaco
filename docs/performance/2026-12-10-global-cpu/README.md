# Réduction CPU transversale — 10 décembre 2026

Travail local dans FEBACO, après la correction des relances du bloc Acteurs.
Référence Git : `420a2cf8fe0329f4c1174fea5b230b14b4efde1f`, avec les modifications
locales préexistantes conservées. Aucun déploiement ni appel Google réel.

## Mesures et décisions

Dix scénarios ont été mesurés sur deux volumes : liste complète des licences,
synthèse par club, fiches Club/Entente/Ligue, membres d’un club, dashboard,
recherche de tableau, tri des numéros de licence et conversion des cellules.
Les autres modules désactivés n’ont pas été réactivés pour cette mesure.

La première mesure séparée avant/après est conservée dans `before.json` et
`after.json`, mais **exclue du chiffrage des gains** : les fonctions témoins
inchangées ralentissaient elles aussi fortement. Le relevé retenu est
`paired.json` : deux versions dans le même processus, sept paires alternées,
trois échauffements, batches calibrés séparément pour chaque fonction et volume.
Le SDK Google est fermé par le harnais compilé ; toute tentative d’accès échoue.

Médianes CPU de processus en millisecondes par appel, fixture de 16 384 licences :

| Calcul | Avant | Après | Interprétation |
|---|---:|---:|---|
| Tri des numéros de licence | 2 470 | 109 | Environ −96 %, sortie et ordre identiques |
| Liste complète des licences | 1 406 | 204 | Environ −85 %, réponse JSON identique |
| Synthèse des licences par club | 109 | 79 | Environ −28 % sur cette fixture |
| Membres et licences d’un club | 3,20 | 2,67 | Petit temps, gain CPU non conclu au vu du bruit ; indexations inutiles supprimées et testées |

Ces pourcentages concernent des calculs synthétiques isolés. Ils ne décrivent
ni la consommation totale en production ni une économie de facturation.
La quantification Windows, la fréquence CPU et les autres programmes restent
des limites. Les témoins non modifiés sont conservés, y compris lorsqu’ils
varient dans un sens défavorable. Aucun gain n’est revendiqué pour eux.

La tentative d’optimisation du dashboard a été retirée : sa CPU n’était pas
améliorée de façon fiable. La ligne `dashboard-summary` de `paired.json` décrit
cet essai écarté. Les fiches territoriales, la recherche et la conversion
restent inchangées ; leur coût ne justifiait pas une modification dans ce lot.

## Changements conservés

- `lib/current-season-domain.ts` : deux `Intl.Collator` réutilisés pour les
  numéros de licence et les noms. Les anciennes options françaises, le tri
  numérique, les absences et les départages par nom/ID sont conservés.
- `lib/licences.ts` : collateurs réutilisés ; compteurs par équipe construits
  en un passage au lieu de refiltrer toutes les licences pour chaque équipe.
  La déduplication, les références, l’ordre des équipes et le scope restent
  identiques.
- Synthèse par club : validité d’une même affiliation calculée une fois dans
  la requête ; nom de tri résolu une fois par ligne. Le cache de validité est
  local à l’appel et ne persiste jamais entre utilisateurs ou requêtes.
- `lib/club-actors.ts` : seules les licences des membres du club sont indexées.
  Les doublons de ces membres, statuts et numéros avec zéros initiaux restent
  traités par les index métier existants.

Pas de modification des sessions, permissions, TTL, lectures fraîches,
mutations ou règles d’admissibilité. Aucun nouveau cache de réponse partagé.

## Boucle de vérification

`tests/global-cpu-work.test.ts` reproduisait avant correction deux travaux
inutiles : une lecture du numéro d’une autre identité et huit validations de
dates pour huit renouvellements sur une même affiliation. Les trois tests
passent après correction, avec comparaison au tri historique dans les deux
directions, accents, numéros équivalents et absences.

Les 47 tests ciblés licences, clubs et saison courante passent.
Chaque scénario du benchmark compare la réponse sérialisée intégrale des
deux versions ; seule la date de rafraîchissement du dashboard est exclue.

Validation finale : TypeScript réussi ; suite complète **410/415**, avec les
mêmes cinq échecs préexistants (deux assertions de fiche Athlète, une de fiche
Club, navigation Licences et inclusion du module national au dashboard).
Les autres modifications locales apparues pendant le travail sont conservées.

Avant push de la livraison regroupée : **411/416**, mêmes cinq échecs
préexistants ; TypeScript et recette Chromium des six écrans réussis. Le lot
inclut aussi le cache des listes, les actions de modification desktop/mobile,
la confirmation d’abandon d’un formulaire et l’entrée Site web désactivée.
Le journal `debug.log` et la modification générée de `next-env.d.ts` sont exclus.

Commandes :

```powershell
node_modules/.bin/tsx.cmd --test tests/global-cpu-work.test.ts tests/licences.test.ts tests/licence-club-summary-work.test.ts tests/club-actors.test.ts tests/current-season.test.ts
node_modules/.bin/tsx.cmd scripts/benchmark-global-cpu.ts paired
npm.cmd run typecheck
npm.cmd test
```

La comparaison utilise l’instantané local antérieur
`.tmp/global-cpu-before/lib/`. Il contient les services avant ce lot, avec les
imports réécrits vers cet instantané pour ne pas mélanger les versions.
Il doit être conservé ou reconstruit depuis la référence ci-dessus avant de
rejouer le benchmark. Les relevés bruts incluent tailles JSON, empreintes,
batches, CPU et durées de chaque échantillon.

Les mesures ne couvrent pas les coûts du réseau, de l’authentification, des
classeurs réels, du navigateur ni la fréquence réelle des parcours en production.
