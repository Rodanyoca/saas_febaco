# Connexion locale — diagnostic du 27 novembre 2026

Base FEBACO : branche `main`, HEAD `47f8f00e74e4401cc1e41a275d87dbdf76f46966`, évolutions locales de connexion et d'harmonisation préservées.

## Constats

- Symptôme communiqué : connexion sur localhost, code 401. Aucun mot de passe demandé ou utilisé par le diagnostic.
- `GET http://localhost:3000/login` répond 200 ; le contenu public correspond à FEBACO, pas à FEVOCO.
- La route POST distingue la requête mal formée (400), l'origine refusée (403), le refus d'authentification générique (401) et la source indisponible (503). Aucun assouplissement de ces protections.
- Lecture Google ciblée avec scope `spreadsheets.readonly`, depuis la configuration locale FEBACO : en-têtes USERS puis colonne e-mail uniquement. L'adresse fournie par le porteur ne correspond à **aucune ligne** après normalisation trim/minuscules. L'adresse et les autres valeurs ne sont pas reproduites ici.
- L'absence de compte explique un refus dans cette configuration. Aucun hash, ancien mot de passe, ligne de profil ou tentative d'un autre compte n'a été affiché. La recherche étant négative, les lectures de statut et de blocage du compte n'ont pas été nécessaires.

## Portée et suite

Ce constat concerne le classeur désigné par les fichiers/configuration locale chargés par le script ; aucune identité de production ni environnement déjà chargé d'un autre processus n'est certifié par cette lecture. Le domaine de l'adresse ne prouve pas à lui seul l'existence ou l'appartenance d'un compte dans une autre application.

Utiliser un compte effectivement créé dans FEBACO. Si le compte ciblé est censé y exister, faire vérifier son provisionnement et le classeur configuré par l'administrateur ; ne pas importer de compte FEVOCO ni créer de droits automatiquement pour contourner le 401.

Aucun changement applicatif, mot de passe, droit, configuration, Sheets/Drive, commit, push ou déploiement. Aucun POST d'authentification réel émis par le diagnostic ; les protections de tentatives restent intactes. Aucun build requis pour cette vérification documentaire et en lecture seule.
