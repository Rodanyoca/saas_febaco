# Correctif du build Vercel — dépendance @next/env

Base : `64369221fc0f8ed60d8733734e47ab0af00c2c62`, branche `livraison/febaco-harmonisation-l1-l5-20261127`. Journal fourni par le porteur : compilation réussie, puis erreur TypeScript TS2307 dans `scripts/benchmark-athlete-sort.ts:3` pendant le build pnpm 10.28.0.

## Cause et correction

`@next/env` était uniquement une dépendance transitive de Next.js 16.2.0. Les scripts `benchmark-athlete-sort.ts`, `migrate-auth.ts` et `reset-febaco-users.ts` la chargent directement. Le `node_modules` npm local la rendait accessible à la racine ; cette visibilité ne constitue pas un contrat valide pour l'installation pnpm de Vercel.

Déclaration directe de `@next/env: 16.2.0` dans `package.json`, dans l'importeur racine `pnpm-lock.yaml` et dans le package racine `package-lock.json`. Les entrées verrouillées de cette même version existaient déjà ; aucune mise à niveau de Next.js, aucune nouvelle résolution de paquet et aucun changement applicatif. Les scripts restent inclus dans TypeScript. Ne pas contourner avec `ignoreBuildErrors` ou une exclusion des scripts.

## Vérifications

- Diagnostic local temporaire `.tmp/verify-next-env.cjs` : le résolveur TypeScript avec visibilité racine limitée aux dépendances déclarées reproduit TS2307 avant correction ; succès après correction. Il contrôle aussi l'accord des versions dans les trois manifestes. Il s'agit d'une simulation de visibilité pnpm, pas d'une installation propre complète.
- pnpm **10.28.0**, identique au journal Vercel : `install --lockfile-only --frozen-lockfile --ignore-scripts --offline` sur copie de `package.json`/`pnpm-lock.yaml` dans `.tmp/pnpm-dependency-check`, succès. Aucun remplacement de `node_modules` du workspace.
- `npm run typecheck` : succès.
- `git diff --check` : succès.

`corepack pnpm@10.28.0 run build` : **succès**, compilation, TypeScript et génération des pages terminés, code de sortie 0. Résultat horodaté dans `correctif-build-vercel-next-env-resultat.json`. Ce build utilise les modules locaux existants ; la cohérence de l'installation pnpm figée a été vérifiée séparément, sans réinstallation complète. Le résultat du nouveau build distant reste à confirmer après push.

Les avertissements du journal sur les scripts de compilation ignorés et `module.register()` ne sont pas l'erreur bloquante signalée. Aucun script de migration ou de réinitialisation utilisateur exécuté ; aucune lecture/écriture métier requise pour ce correctif. `debug.log` local est préservé hors commit.
