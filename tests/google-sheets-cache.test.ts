import test from "node:test"
import assert from "node:assert/strict"
const { createSheetsHarness, tick, gate } = require("./helpers/sheets-cache.cjs")
const p = { block: "acteurs", sheet: "ATHLETES", range: "A:ZZ" }

test("single + batch compatibles : une seule plage envoyée au SDK", async () => {
  const h = createSheetsHarness()
  const [one, batch] = await Promise.all([h.read.readSheetRows(p), h.read.readSheetRowsBatch({ block: p.block, sheets: [p.sheet] })])
  assert.deepEqual(one, batch.ATHLETES)
  assert.equal(h.state.calls.length, 1)
  assert.equal(h.state.calls[0].ranges.length, 1)
})
test("invalidation : ancienne réponse non réinsérée, lecture fraîche indépendante", async () => {
  const h = createSheetsHarness(), release = gate(h)
  const old = h.read.readSheetRows(p); await tick()
  h.state.version = 2; h.read.invalidateSheetReadCache(p.block, p.sheet)
  h.state.hold = null
  const freshRead = h.read.readSheetRows({ ...p, fresh: true }); await tick(); release()
  const fresh = await freshRead
  assert.equal(fresh[0].version, "2")
  assert.equal((await old)[0].version, "1")
  assert.equal((await h.read.readSheetRows(p))[0].version, "2")
})
test("fresh ne rejoint pas un pending ordinaire et ne reçoit jamais le repli quota périmé", async () => {
  const h = createSheetsHarness(); await h.read.readSheetRows(p)
  h.state.now = 120001; const release = gate(h)
  const old = h.read.readSheetRows(p); await tick(); h.state.hold = null; h.state.version = 2
  const fresh = h.read.readSheetRows({ ...p, fresh: true }); await tick(); release()
  assert.equal((await fresh)[0].version, "2"); await old
  assert.equal((await h.read.readSheetRows(p))[0].version, "2", "La réponse ordinaire tardive ne remplace pas la fraîche")
  h.state.fail = new h.RequestError("QUOTA_EXCEEDED", "Synthetic quota", 429, true)
  await assert.rejects(h.read.readSheetRows({ ...p, fresh: true }), (e: any) => e.code === "QUOTA_EXCEEDED")
})
test("deux fresh compatibles coalescent ; une lecture ordinaire peut les rejoindre", async () => {
  const h = createSheetsHarness(), release = gate(h)
  const a = h.read.readSheetRows({ ...p, fresh: true }); await tick()
  const b = h.read.readSheetRowsBatch({ block: p.block, sheets: [p.sheet], fresh: true }), c = h.read.readSheetRows(p)
  release(); assert.deepEqual(await a, (await b).ATHLETES); assert.deepEqual(await c, await a)
  assert.equal(h.state.calls.length, 1)
})
test("batch partiellement chaud, ordre, doublons et clés de casse conservés", async () => {
  const h = createSheetsHarness(); await h.read.readSheetRows({ block: "referentiel", sheet: "SAISON", range: "A:C" })
  const batch = await h.read.readSheetRowsBatch({ block: "referentiel", sheets: ["SAISON", "SEXES", "SAISON", "saison"] })
  assert.deepEqual(Object.keys(batch), ["SAISON", "SEXES", "saison"])
  assert.deepEqual(batch.SAISON, batch.saison); assert.equal(h.state.calls.length, 2)
  assert.equal(h.state.calls[1].ranges.length, 1)
})
test("quota ordinaire : repli conservé sans renouveler le TTL, panne ordinaire visible", async () => {
  const h = createSheetsHarness(); await h.read.readSheetRows(p); h.state.now = 120001
  h.state.fail = new h.RequestError("QUOTA_EXCEEDED", "Synthetic quota", 429, true)
  assert.equal((await h.read.readSheetRows(p))[0].version, "1")
  await h.read.readSheetRows(p); assert.equal(h.state.calls.length, 3)
  h.state.fail = new h.RequestError("UNAVAILABLE", "Synthetic outage", 503, true)
  await assert.rejects(h.read.readSheetRows(p), (e: any) => e.code === "UNAVAILABLE")
})
test("invalidation : aucun repli quota capturé avant la barrière", async () => {
  const h = createSheetsHarness(); await h.read.readSheetRows(p); h.state.now = 120001
  const release = gate(h); h.state.fail = new h.RequestError("QUOTA_EXCEEDED", "Synthetic quota", 429, true)
  const pending = h.read.readSheetRows(p); const rejected = assert.rejects(pending, (e: any) => e.code === "QUOTA_EXCEEDED")
  await tick(); h.read.invalidateSheetReadCache(p.block, p.sheet); release(); await rejected
})
test("largeurs incompatibles et classeurs différents ne sont pas confondus", async () => {
  const h = createSheetsHarness()
  await Promise.all([h.read.readSheetRows({ ...p, range: "A:H" }), h.read.readSheetRowsBatch({ block: p.block, sheets: [p.sheet] })])
  assert.equal(h.state.calls.reduce((n: number, c: any) => n + c.ranges.length, 0), 2)
  await h.read.readSheetRows({ block: "structure", sheet: "ATHLETES", range: "A:H" })
  assert.equal(h.state.calls.length, 2)
})
test("cache chaud et expiration ; nettoyage des pending après échec", async () => {
  const h = createSheetsHarness(); await h.read.readSheetRows(p); await h.read.readSheetRows(p); assert.equal(h.state.calls.length, 1)
  h.state.now = 120001; h.state.fail = new Error("Synthetic error"); await assert.rejects(h.read.readSheetRows(p))
  h.state.fail = null; h.state.version = 2; assert.equal((await h.read.readSheetRows(p))[0].version, "2")
  assert.equal(h.read.getSheetCacheMetrics().pending, 0)
})

test("cellules partagées, filtrage territorial distinct dans chaque contexte async", async () => {
  const h = createSheetsHarness()
  const data = { LIGUES: [{ id_ligue: "G1" }, { id_ligue: "G2" }], ENTENTES: [{ id_entente: "E1", id_ligue: "G1" }, { id_entente: "E2", id_ligue: "G2" }], CLUBS: [{ id_club: "C1", id_entente: "E1" }, { id_club: "C2", id_entente: "E2" }], EQUIPES: [{ id_equipe: "T1", id_club: "C1" }, { id_equipe: "T2", id_club: "C2" }], ATHLETE_AFFILIATIONS: [{ id_athlete: "A", id_equipe: "T1" }, { id_athlete: "B", id_equipe: "T2" }] }
  const left = h.scope.buildScopeIndex({ idLigue: "G1" }, data), right = h.scope.buildScopeIndex({ idEntente: "E2" }, data)
  h.state.cells = [["id_athlete"], ["A"], ["B"]]
  const [a, b] = await Promise.all([h.context.withDataScope(left, () => h.read.readSheetRows(p)), h.context.withDataScope(right, () => h.read.readSheetRowsBatch({ block: p.block, sheets: [p.sheet] }))])
  assert.deepEqual(a.map((r: any) => r.id_athlete), ["A"]); assert.deepEqual(b.ATHLETES.map((r: any) => r.id_athlete), ["B"])
  assert.equal(h.state.calls.length, 1)
  assert.equal((await h.context.withDataScope(null, () => h.read.readSheetRows(p))).length, 2)
})
test("écriture simulée : invalidation réelle du helper, confirmation fraîche indépendante", async () => {
  const h = createSheetsHarness(), release = gate(h)
  const old = h.read.readSheetRows(p); await tick(); h.state.allowWrites = true
  await h.read.writeSheetRowByHeaders({ block: p.block, sheet: p.sheet, idHeader: "id", id: "ROW", values: { version: "2" }, mode: "update" })
  h.state.hold = null; assert.equal((await h.read.readSheetRows({ ...p, fresh: true }))[0].version, "2")
  release(); await old; assert.equal((await h.read.readSheetRows(p))[0].version, "2"); assert.equal(h.state.writeCalls, 1)
})
test("batch supérieur à la capacité du cache : toutes les réponses conservées", async () => {
  const h = createSheetsHarness(), sheets = Array.from({ length: 105 }, (_,i) => "S"+i)
  const result = await h.read.readSheetRowsBatch({ block: "acteurs", sheets })
  assert.equal(Object.keys(result).length, 105); assert.ok(Object.values(result).every((rows: any) => rows[0].version === "1"))
  assert.ok(h.read.getSheetCacheMetrics().entries <= 100); assert.equal(h.read.getSheetCacheMetrics().pending, 0)
})
test("TTL référentiel conservé et résultat vide distinct d'une erreur", async () => {
  const h = createSheetsHarness(), ref = { block: "referentiel", sheet: "SAISON", range: "A:C" }
  h.state.cells = []; assert.deepEqual(await h.read.readSheetRows(ref), [])
  h.state.now = 899999; await h.read.readSheetRows(ref); assert.equal(h.state.calls.length, 1)
  h.state.now = 900001; await h.read.readSheetRows(ref); assert.equal(h.state.calls.length, 2)
  h.state.fail = new Error("Synthetic outage"); await assert.rejects(h.read.readSheetRows({ ...ref, fresh: true }))
})
test("deux invalidations successives : seule la dernière génération remplit le cache", async () => {
  const h = createSheetsHarness(), release1 = gate(h), a = h.read.readSheetRows(p); await tick()
  h.read.invalidateSheetReadCache(p.block, p.sheet); h.state.version = 2
  const release2 = gate(h), b = h.read.readSheetRows({ ...p, fresh: true }); await tick()
  h.read.invalidateSheetReadCache(p.block, p.sheet); h.state.version = 3; h.state.hold = null
  assert.equal((await h.read.readSheetRows({ ...p, fresh: true }))[0].version, "3")
  release2(); await b; release1(); await a; assert.equal((await h.read.readSheetRows(p))[0].version, "3")
})
test("fresh et ordinaire simultanés restent incompatibles ; invalidation avant envoi sans perte", async () => {
  const h = createSheetsHarness()
  await Promise.all([h.read.readSheetRows(p), h.read.readSheetRows({ ...p, fresh: true })])
  assert.equal(h.state.calls.length, 2, "La fraîcheur ne doit pas être sacrifiée pour économiser un appel")
  h.read.invalidateSheetReadCache(p.block, p.sheet)
  const old = h.read.readSheetRows(p)
  h.read.invalidateSheetReadCache(p.block, p.sheet); h.state.version = 2
  const latest = h.read.readSheetRows(p)
  assert.equal((await latest)[0].version, "2"); await old
  assert.equal((await h.read.readSheetRows(p))[0].version, "2")
  assert.equal(h.read.getSheetCacheMetrics().pending, 0)
})
