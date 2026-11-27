# Réponse, JSON exploitable et visibilité — 27 novembre

Mesures locales à délais injectés, pas une comparaison de vitesse de production. `—` : étape non observée, annulée ou sans critère visible suivi. Les autres requêtes et initiateurs restent dans les JSON bruts.

| Scénario | Requête | Départ ms | Réponse ms | JSON lu ms | État visible suivi ms | JSON → état visible ms |
|---|---|---:|---:|---:|---:|---:|
| febaco-first-list | GET /api/athletes (200) | 328.80 | 540.60 | 545.80 | 701.30 | 155.50 |
| febaco-focus-visible | GET /api/athletes (200) | 443.20 | 649.70 | 650.60 | 727.20 | 76.60 |
| febaco-focus-visible | GET /api/athletes (AbortError) | 769.60 | — | — | — | — |
| febaco-focus-visible | GET /api/athletes (200) | 856.70 | 1033.20 | 1034.90 | 1092.20 | 57.30 |
| febaco-detail-and-fixture-mutation | GET /api/athletes (200) | 336.50 | 399.50 | 400.60 | 512.00 | 111.40 |
| febaco-detail-and-fixture-mutation | GET /api/affiliations/athlete (200) | 468.10 | 752.20 | 752.70 | 788.00 | 35.30 |
| febaco-detail-and-fixture-mutation | GET /api/athlete-licences (200) | 469.70 | 1004.50 | 1005.30 | 1037.60 | 32.30 |
| febaco-detail-and-fixture-mutation | GET /api/athlete-licences (200) | 2922.30 | 3514.60 | 3518.20 | 3636.60 | 118.40 |
| febaco-slow-source | GET /api/athletes (200) | 345.70 | 1993.60 | 1994.30 | 2060.70 | 66.40 |
| febaco-real-error-fixture | GET /api/athletes (503) | 340.80 | 549.00 | 549.70 | 571.50 | 21.80 |
| febaco-real-error-fixture | GET /api/athletes (200) | 683.10 | 878.60 | 879.70 | 952.70 | 73.00 |
| febaco-detail-focus | GET /api/athletes (200) | 338.60 | 391.90 | 392.70 | 460.50 | 67.80 |
| febaco-detail-focus | GET /api/affiliations/athlete (200) | 417.80 | 700.10 | 701.40 | 718.70 | 17.30 |
| febaco-detail-focus | GET /api/athlete-licences (200) | 419.40 | 955.10 | 956.10 | 997.90 | 41.80 |
| febaco-detail-focus | GET /api/affiliations/athlete (AbortError) | 1800.50 | — | — | — | — |
| febaco-detail-focus | GET /api/affiliations/athlete (200) | 1847.40 | 2115.50 | 2116.10 | 2141.10 | 25.00 |
| febaco-controlled-remount | GET /api/athletes (200) | 472.30 | 673.40 | 674.20 | 736.30 | 62.10 |
| febaco-controlled-remount | GET /api/athletes (200) | 760.00 | 811.50 | 812.10 | 862.90 | 50.80 |
| febaco-controlled-remount | GET /api/affiliations/athlete (200) | 833.20 | 1109.90 | 1110.40 | 1136.40 | 26.00 |
| febaco-controlled-remount | GET /api/athlete-licences (200) | 835.10 | 1362.90 | 1363.40 | 1403.30 | 39.90 |
| febaco-controlled-remount | GET /api/athletes (200) | 1602.50 | 1807.00 | 1807.90 | 1848.50 | 40.60 |
| febaco-controlled-remount | GET /api/athletes (200) | 2564.00 | 2609.30 | 2609.70 | 2629.10 | 19.40 |
| febaco-controlled-remount | GET /api/affiliations/athlete (200) | 2615.30 | 2893.80 | 2894.50 | 2917.10 | 22.60 |
| febaco-controlled-remount | GET /api/athlete-licences (200) | 2615.90 | 3134.60 | 3135.20 | 3171.70 | 36.50 |
