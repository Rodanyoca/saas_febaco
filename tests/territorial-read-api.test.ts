import test from "node:test"
import assert from "node:assert/strict"
import { build } from "esbuild"
import { createRequire } from "node:module"
import { resolve } from "node:path"
import { buildScopeIndex } from "../lib/auth/territorial-scope"

test("API de fiche réelle : session absente, périmètre, droits UI et erreurs de source", async () => {
  const data = { LIGUES: [{ id_ligue: "01", nom_ligue: "Ligue" }, { id_ligue: "02", nom_ligue: "Autre ligue" }], ENTENTES: [{ id_entente: "0101", id_ligue: "01" }, { id_entente: "0201", id_ligue: "02" }], CLUBS: [{ id_club: "1", id_entente: "0101" }, { id_club: "2", id_entente: "0201" }], EQUIPES: [] }
  const state = { user: null as null | Record<string, unknown>, data, fail: false, contacts: 0 }
  const globals = globalThis as typeof globalThis & { __territorialRead?: typeof state }
  globals.__territorialRead = state
  const result = await build({ stdin: { contents: `export {handleTerritorialRead} from './app/api/_territorial-read';export {withDataScope} from './lib/auth/data-context'`, resolveDir: process.cwd(), loader: "ts" }, bundle: true, platform: "node", format: "cjs", write: false, logLevel: "silent", packages: "external", plugins: [{ name: "isolated-sheets-session", setup(b) {
    b.onResolve({ filter: /^@\/lib\/(auth-session|google-sheets)$/ }, args => ({ path: args.path, namespace: "fixture" }))
    b.onLoad({ filter: /.*/, namespace: "fixture" }, args => ({ loader: "ts", resolveDir: process.cwd(), contents: args.path.endsWith("auth-session")
      ? `export async function getSessionUser(){return globalThis.__territorialRead.user}`
      : `import {scopeReadRows} from ${JSON.stringify(resolve("lib/auth/data-context.ts"))};export async function readSheetRowsBatch({block,sheets}){const s=globalThis.__territorialRead;if(s.fail)throw Error('PRIVATE_INTERNAL_ERROR');return Object.fromEntries(sheets.map(name=>[name,scopeReadRows(name,s.data[name]||[])]))};export async function readSheetRows(){return []};export async function readSheet(){globalThis.__territorialRead.contacts++;throw Error('missing contacts')};export function sheetValuesToRows(){return []};export function appendSheetRowsAtomically(){throw Error('No writes permitted')};export function upsertSheetRowsAtomically(){throw Error('No writes permitted')};export function writeSheetRowByHeaders(){throw Error('No writes permitted')}` }))
  } }] })
  const mod = { exports: {} as { handleTerritorialRead: (kind: string, id: string) => Promise<Response>; withDataScope: <T>(scope: unknown, work: () => T) => T } }
  new Function("require", "module", "exports", result.outputFiles[0].text)(createRequire(resolve("package.json")), mod, mod.exports)
  try {
    assert.equal((await mod.exports.handleTerritorialRead("clubs", "1")).status, 401)
    state.user = { role: "entente", typeUser: "VIEWER", ententeId: "0101" }
    const scope = buildScopeIndex({ idLigue: "01", idEntente: "0101" }, data)
    const own = await mod.exports.withDataScope(scope, () => mod.exports.handleTerritorialRead("clubs", "1"))
    assert.equal(own.status, 200); assert.equal((await own.json()).canEdit, false)
    const contactCalls = state.contacts
    assert.equal((await mod.exports.withDataScope(scope, () => mod.exports.handleTerritorialRead("clubs", "2"))).status, 404)
    assert.equal(state.contacts, contactCalls)
    state.user = { role: "federal", typeUser: "ADMIN" }
    const federal = await mod.exports.handleTerritorialRead("ligues", "01")
    assert.equal(federal.status, 200); assert.equal((await federal.json()).canEdit, true)
    state.fail = true
    const failure = await mod.exports.handleTerritorialRead("clubs", "1")
    assert.equal(failure.status, 503); assert.ok(!(await failure.text()).includes("PRIVATE_INTERNAL_ERROR"))
  } finally { delete globals.__territorialRead }
})
