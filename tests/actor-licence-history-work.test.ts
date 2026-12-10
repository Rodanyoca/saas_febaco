import test from "node:test"
import assert from "node:assert/strict"
import { listActorLicenseHistory, listActorLicenses, type ActorLicenseType } from "../lib/actor-licences"
import type { readSheetRows, SheetRow } from "../lib/google-sheets"

test("individual histories equal the general view but read only the requested actor family", async () => {
  for (const [typeId, sheet, idKey] of [
    ["TAC002", "COACHS", "id_coach"], ["TAC003", "OFFICIELS", "id_officiel"],
    ["TAC004", "ARBITRES", "id_arbitre"], ["TAC005", "MEDECINS", "id_medecin"],
  ] as const) {
    let unrelatedEnrichments = 0
    const data: Record<string, SheetRow[]> = {
      ACTEURS_LICENCES: [
        { id_licence: "L0", id_acteur: "0001", id_type_acteur: typeId, numero_licence: "0007", id_statut_licence: "ACTIVE", date_fin_validite: "2027-01-01" },
        { id_licence: "L1", id_acteur: "1", id_type_acteur: typeId, get numero_licence() { unrelatedEnrichments++; return "7" } },
        { id_licence: "L2", id_acteur: "0001", id_type_acteur: "TAC099" },
      ],
      [sheet]: [{ [idKey]: "0001", nom_complet: "Fixture" }, { [idKey]: "1", nom_complet: "Other" }],
    }
    const reads: string[] = []
    const readRows: typeof readSheetRows = async params => {
      const name = typeof params === "string" ? params : params.sheet
      reads.push(name); return data[name] || []
    }
    const deps = { readRows, appendRows: async () => { throw Error("No writes") }, upsertRows: async () => { throw Error("No writes") } } as never
    const result = await listActorLicenseHistory(typeId, "0001", deps, "2026-12-10")
    assert.equal(unrelatedEnrichments, 0, "Filter exact identity before enrichment")
    assert.deepEqual(reads.sort(), ["ACTEURS_LICENCES", "TYPES_ACTEURS", "CYCLES_LICENCES", "STATUT_LICENCE", sheet].sort())
    assert.deepEqual(Object.keys(result), ["licenses"], "No global options, summaries or other actors in the history payload")
    const general = await listActorLicenses({}, deps, "2026-12-10")
    assert.deepEqual(result.licenses, general.licenses.filter(row => row.typeId === typeId && row.actorId === "0001"))
    assert.equal(result.licenses[0].number, "0007")
  }
})

test("invalid history identity is rejected before any data reads", async () => {
  const deps = { readRows: async () => { throw Error("Unexpected read") } } as never
  for (const [typeId, id] of [["TAC001", "0001"], ["TAC002", ""], ["constructor", "0001"]]) {
    await assert.rejects(() => listActorLicenseHistory(typeId as ActorLicenseType, id, deps), { code: "VALIDATION" })
  }
})
