# Observation Vercel du 27 novembre

La CLI Vercel 64.5.0 est présente. Le premier contrôle d'identité a échoué dans le réseau restreint ; sa reprise réseau autorisée a confirmé une authentification CLI (`mesures/production-access-retry.json`). Ce contrôle ne prouve aucune version servie.

La lecture passive des métadonnées des projets n'a pas abouti : le processus CLI Windows a échoué avec l'assertion `UV_HANDLE_CLOSING` dans `src/win/async.c`. Aucun résultat projet/déploiement/alias exploitable n'a été enregistré. La version de production des trois applications reste donc **non vérifiée**. Aucune conclusion sur un projet absent ou un refus de droits ne peut être tirée de cet échec technique.

Aucun parcours HTTP de l'application, aucune lecture de journaux, aucune métrique CPU, aucune requête Observability Plus et aucune mutation n'ont été exécutés. Les SHA et publications cités dans les documents historiques restent historiques. La suite est une vérification manuelle des métadonnées depuis le tableau de bord Vercel autorisé, puis une observation authentifiée normale selon `recette.md`.
