# Sécurité et accès

Ce guide décrit les contrôles visibles dans le code. Il ne constitue pas un
audit de sécurité ni une attestation de configuration du déploiement.

## Compte et session

- Les comptes sont lus depuis `USERS`; les droits explicites sont stockés dans
  `USER_AUTORISATIONS`.
- Le profil utilisateur est `ADMIN` ou `VIEWER`; le compte a aussi un statut,
  un indicateur de superadministration et une version de session.
- Le mot de passe est vérifié sous forme scrypt versionnée. La politique de
  création exige 12 à 128 caractères et rejette quelques mots de passe
  courants.
- Le jeton de session HMAC de 8 heures contient l’identifiant du compte, sa
  version et les instants d’émission/expiration; il ne transporte pas le rôle
  ou le rattachement territorial comme source d’autorité.
- Chaque résolution recharge le compte et contrôle son statut, sa version de
  session et l’éventuel accès temporaire. Le cookie est HttpOnly, SameSite
  Lax, Secure en production.
- Dix échecs successifs dans une fenêtre de 30 minutes déclenchent un blocage
  temporaire de 30 minutes. À partir du cinquième échec, un délai progressif
  est appliqué.
- Les changements de mot de passe et l’activation d’un compte incrémentent la
  version de session.

Les paramètres sont définis notamment dans
[`lib/auth/password-policy.ts`](../lib/auth/password-policy.ts),
[`lib/auth/session-token.ts`](../lib/auth/session-token.ts) et
[`lib/auth/session-resolution.ts`](../lib/auth/session-resolution.ts).

## Droits métier

Les blocs déclarés sont `AUT-ADM`, `AUT-SPT` et `AUT-COM`. Une affectation
explicite doit être active à la date courante en fuseau `Africa/Kinshasa`.
L’action d’écriture requiert également un compte `ADMIN`, sauf superadmin.

| Périmètre de route | Droit attendu par la politique |
|---|---|
| `/parametres` et son API | Superadministrateur |
| Activités et Documents | Bloc `AUT-ADM` |
| Dashboard et blocs sportifs (Structure, Acteurs, Affiliations, Licences, Compétitions, Équipes nationales) | Bloc `AUT-SPT` |

`AUT-COM` est défini dans le modèle mais aucune route correspondante n’a été
identifiée dans la politique inspectée. Ne pas déduire une fonctionnalité
disponible de la seule présence de ce bloc.

Les écritures des profils territoriaux sont refusées. Plusieurs handlers
vérifient également `user.role === "federal"`; un bouton masqué dans
l’interface ne remplace jamais ces gardes serveur.

## Périmètre territorial

Le rôle historique est dérivé des rattachements : entente, ligue ou fédéral.
Le périmètre est construit depuis la hiérarchie et les affiliations actuelles,
puis appliqué avant de retourner les lignes des feuilles concernées.

Le périmètre couvre les structures territoriales, les équipes, certains acteurs
affiliés, affiliations, licences et relations d’Activités/Documents. Les
acteurs sans chemin d’affiliation territorial reconnu ne sont pas rendus
visibles par simple rapprochement de nom. Certaines données de Compétitions
et d’Équipes nationales restent globales pour les utilisateurs ayant le droit
sportif; le code ne fournit pas un filtrage territorial universel de toutes les
feuilles.

Un identifiant territorial absent ou ambigu, ou une incohérence entre ligue et
entente, entraîne un refus plutôt qu’un périmètre élargi.

## Garde des routes

`proxy.ts` vérifie origine et session, puis politique et droits. Les handlers
enveloppés par `protectedRoute` refont les contrôles, installent le contexte de
données et renvoient `Cache-Control: private, no-store`.

Les mutations exigent une origine correspondant à l’origine publique de la
requête. Les erreurs d’autorisation n’exposent pas les détails internes.
Les corps JSON dédiés à l’authentification sont limités à 8 Kio.

## Journalisation et limites

Les opérations métier passent par le journal d’audit utilisateur. Le contrôle
du journal peut empêcher une mutation; si l’écriture métier a réussi mais que
l’écriture du résultat d’audit échoue ensuite, le client peut recevoir une
erreur alors que les données ont changé. Vérifier avant toute nouvelle
tentative.

Le cache des utilisateurs et droits est local au processus et de courte durée;
il n’est pas un mécanisme de révocation instantanée partagé entre instances.
Google Sheets ne fournit pas de compteur distribué atomique pour les tentatives
concurrentes ni de transaction entre journal et données métier.

Ne pas placer de secret, hash, jeton, mot de passe ou valeur d’environnement
dans la documentation. Pour la configuration, voir
[Exploitation et qualité](./exploitation-et-qualite.md).
