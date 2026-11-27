import test from "node:test"
import assert from "node:assert/strict"
import { build } from "esbuild"
import { readFile } from "node:fs/promises"
import { resolve } from "node:path"
import { createRequire } from "node:module"
import { buildScopeIndex } from "../lib/auth/territorial-scope"

test("detail athletes: equivalent responses, duplicates, real guard and territorial filtering", async () => {
  const rows = [
    { id_athlete: " ATH-X ", nom_complet: "Zulu", date_naissance: "2000-01-01", id_sexe: "M" },
    { id_athlete: "ath-x", nom_complet: "Alpha", date_naissance: "01/01/2001", id_sexe: "F" },
    { id_athlete: "ATH-X", nom_complet: "alpha", statut: "ACTIF" },
    { id_athlete: "OTHER", nom_complet: "Outside" },
    { id_athlete: "", nom_complet: "Empty" },
  ]
  const state = { session: true, activation: false, granted: true, failed: false, reads: 0, normalized: 0, sorted: [] as number[], scope: null as ReturnType<typeof buildScopeIndex> | null }
  ;(globalThis as any).__athleteIdFixture = state
  const virtual: Record<string, string> = {
    "../auth-session": `export async function getResolvedSession(){const s=globalThis.__athleteIdFixture;return s.session?{user:{idUser:'U',typeUser:'VIEWER',estSuperAdmin:false},requiresActivation:s.activation}:null}`,
    "@/lib/auth-session": "export const getSessionUser=async()=>globalThis.__athleteIdFixture.session?{}:null",
    "../users/data": "export const getAuthorizationsForUser=async()=>globalThis.__athleteIdFixture.granted?[{idUser:'U',idBlocAutorisation:'AUT-SPT',statut:'ACTIF',dateDebut:'2000-01-01'}]:[]",
    "../users/google-adapter": "export const createGoogleUsersSheetsAdapter=()=>({})",
    "./scope-source": "export const loadScopeIndex=async()=>globalThis.__athleteIdFixture.scope",
    "../audit/logger": "export const writeAudit=async()=>{}",
    "@/app/api/_actor-write": "export const handleActorWrite=()=>{throw Error('No writes')}",
    "@/lib/current-season": "export const loadSeasonSettings=async()=>({currentSeasonId:'S1',currentSeason:{id:'S1'}})",
    "@/lib/google-sheets": `import {scopeReadRows} from ${JSON.stringify(resolve("lib/auth/data-context.ts"))};
      export const pickFirst=(row,keys)=>{for(const key of keys){const v=row[key];if(typeof v==='string'&&v.trim())return v.trim()}return ''};
      export const writeSheetRowByHeaders=()=>{throw Error('No writes')};
      export async function readSheetRows({sheet}){const s=globalThis.__athleteIdFixture;s.reads++;if(s.failed)throw Error('offline');return scopeReadRows(sheet,sheet==='ATHLETES'?${JSON.stringify(rows)}:sheet==='CATEGORIES_AGE'?[{age_min:'0',age_max:'100',nom_categorie_age:'Toutes'}]:[])};`,
  }
  async function compile(before: boolean) {
    const route = await readFile("app/api/athletes/route.ts", "utf8")
    const compiled = await build({ stdin: { contents: before ? route.replace('listActors("athletes", id)', 'listActors("athletes")') : route, resolveDir: process.cwd(), loader: "ts" }, bundle: true, write: false, platform: "node", format: "cjs", packages: "external", plugins: [{ name: "sources", setup(b) {
      b.onResolve({ filter: /.*/ }, a => a.path in virtual ? { path: a.path, namespace: "fixture" } : undefined)
      b.onLoad({ filter: /.*/, namespace: "fixture" }, a => ({ contents: virtual[a.path], loader: "js", resolveDir: process.cwd() }))
      b.onLoad({ filter: /[\\/]actors\.ts$/ }, async a => ({ contents: (await readFile(a.path, "utf8")).replace('  const config=actorConfig[kind]\n  const result:', '  globalThis.__athleteIdFixture.normalized++;\n  const config=actorConfig[kind]\n  const result:').replace('  const config=actorConfig[kind]\r\n  const result:', '  globalThis.__athleteIdFixture.normalized++;\n  const config=actorConfig[kind]\n  const result:'), loader: "ts" }))
      b.onLoad({ filter: /[\\/]athlete-sort\.ts$/ }, async a => ({ contents: (await readFile(a.path, "utf8")).replace('  return [...athletes]', '  globalThis.__athleteIdFixture.sorted.push(athletes.length);\n  return [...athletes]'), loader: "ts" }))
    } }] })
    const mod = { exports: {} as { GET: (r: Request) => Promise<Response> } }
    new Function("require", "module", "exports", compiled.outputFiles[0].text)(createRequire(resolve("package.json")), mod, mod.exports)
    return async (query: string) => { const r = await mod.exports.GET(new Request("https://febaco.invalid/api/athletes" + query)); return { status: r.status, body: await r.json(), cache: r.headers.get("cache-control") } }
  }
  try {
    const before = await compile(true), after = await compile(false)
    const queries = ["", "?id=", "?id=%20", "?id=ATH-X", "?id=%20aTh-X%20", "?id=OTHER", "?id=unknown", "?id=ATH-X&search=alpha", "?id=ATH-X&search=zulu", "?id=ATH-X&search=absent", "?id=ATH-X&sort=licence&direction=desc", "?search=alpha", "?id=OTHER&id=ATH-X", "?id=ATH-X&search=ACTIF"]
    const scope = buildScopeIndex({ idLigue: "L1" }, { LIGUES: [{ id_ligue: "L1" }], ENTENTES: [{ id_entente: "E1", id_ligue: "L1" }], CLUBS: [{ id_club: "C1", id_entente: "E1" }], EQUIPES: [{ id_equipe: "T1", id_club: "C1" }], ATHLETE_AFFILIATIONS: [{ id_athlete: "ATH-X", id_equipe: "T1" }] })
    const ententeScope = buildScopeIndex({ idEntente: "E1" }, { ENTENTES: [{ id_entente: "E1", id_ligue: "L1" }], CLUBS: [{ id_club: "C1", id_entente: "E1" }], EQUIPES: [{ id_equipe: "T1", id_club: "C1" }], ATHLETE_AFFILIATIONS: [{ id_athlete: "ATH-X", id_equipe: "T1" }] })
    for (const territory of [null, scope, ententeScope]) {
      state.scope = territory
      for (const query of queries) assert.deepEqual(await after(query), await before(query), query)
    }
    assert.deepEqual((await after("?id=OTHER")).body, { athletes: [] }, "outside territory stays invisible")
    state.scope = null; state.normalized = 0; state.sorted = []
    await after("?id=OTHER")
    assert.equal(state.normalized, 1); assert.deepEqual(state.sorted, [])
    state.normalized = 0; state.sorted = []
    const duplicates = await after("?id=ATH-X")
    assert.deepEqual(duplicates.body.athletes.map((r: any) => r.nomComplet), ["Alpha", "alpha", "Zulu"])
    assert.equal(state.normalized, 3); assert.deepEqual(state.sorted, [3])
    state.normalized = 0; await after("?id=unknown"); assert.equal(state.normalized, 0)
    for (const [field, status] of [["session", 401], ["granted", 403], ["activation", 403]] as const) {
      state[field] = field === "activation"
      const reads = state.reads
      const result = await after("?id=ATH-X")
      assert.equal(result.status, status); assert.deepEqual(result, await before("?id=ATH-X")); assert.equal(state.reads, reads)
      state[field] = field !== "activation"
    }
    state.failed = true
    assert.equal((await after("?id=ATH-X")).status, 503)
    assert.deepEqual(await after("?id=ATH-X"), await before("?id=ATH-X"))
  } finally { delete (globalThis as any).__athleteIdFixture }
})
