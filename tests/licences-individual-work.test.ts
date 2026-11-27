import test from "node:test"
import assert from "node:assert/strict"
import { getAthleteLicenceEligibility, listAthleteLicences } from "../lib/licences"
import { listAffiliations } from "../lib/affiliations"
import type { readSheetRows, SheetRow } from "../lib/google-sheets"

function setup() {
  let unrelatedNames = 0
  const data: Record<string, SheetRow[]> = {
    ATHLETES: [{ id_athlete: "0001", nom_complet: "Synthétique 0001" }, { id_athlete: "1", get nom_complet() { unrelatedNames++; return "Autre identité" } }],
    ATHLETE_AFFILIATIONS: [{ id_affiliation_athlete: "A0", id_athlete: "0001", id_equipe: "T0", date_debut: "2020-01-01", date_fin: "", id_statut_affiliation: "SAF001" }, { id_affiliation_athlete: "A1", id_athlete: "1", id_equipe: "T1", date_debut: "2020-01-01", date_fin: "", id_statut_affiliation: "SAF001" }],
    ATHLETE_LICENCES: [{ id_licence: "L0", id_athlete: "0001", id_affiliation_athlete: "A0", id_saison: "S", numero_licence: "00077", id_statut_licence: "STL001" }, { id_licence: "L1", id_athlete: "1", id_affiliation_athlete: "A1", id_saison: "S", numero_licence: "77", id_statut_licence: "STL001" }],
    EQUIPES: [{ id_equipe: "T0", id_club: "C0" }, { id_equipe: "T1", id_club: "C1" }],
    CLUBS: [{ id_club: "C0", id_entente: "E0" }, { id_club: "C1", id_entente: "E1" }],
    ENTENTES: [{ id_entente: "E0", id_ligue: "G0" }, { id_entente: "E1", id_ligue: "G1" }],
    SAISON: [{ id_saison: "S", nom_saison: "2026" }],
  }
  const reads: string[] = []
  const readRows: typeof readSheetRows = async params => { const sheet = typeof params === "string" ? params : params.sheet; reads.push(sheet); return data[sheet] || [] }
  const deps = { readRows, appendRows: async () => { throw Error("No writes") }, upsertRows: async () => { throw Error("No writes") }, writeRow: async () => { throw Error("No writes") } }
  return { data, deps, reads, unrelatedNames: () => unrelatedNames }
}

test("histoires individuelles : zéro initial conservé, aucune présentation d'une autre identité", async () => {
  const s = setup()
  const licences = await listAthleteLicences({ athleteId: "0001" }, { role: "federal" }, s.deps)
  const affiliations = await listAffiliations("athlete", { actorId: "0001" }, s.deps)
  assert.deepEqual(licences.licences.map(row => [row.id, row.numero]), [["L0", "00077"]])
  assert.deepEqual(affiliations.map(row => row.id), ["A0"])
  assert.equal(s.unrelatedNames(), 0)
  assert.equal(s.reads.length, 17) // Same sources and security seams; no new I/O shortcut.
})

test("admissibilité : compter aussi la seconde affiliation active dans une autre équipe", async () => {
  const s = setup()
  s.data.ATHLETE_AFFILIATIONS.push({ ...s.data.ATHLETE_AFFILIATIONS[0], id_affiliation_athlete: "A2", id_equipe: "T1" })
  for (const query of [{ mode: "ATHLETE" as const, athleteId: "0001", seasonId: "S" }, { mode: "EQUIPE" as const, teamId: "T0", seasonId: "S" }]) {
    assert.deepEqual((await getAthleteLicenceEligibility(query, { role: "federal" }, s.deps)).candidates, [])
  }
})

test("réponse hors périmètre et référence absente restent filtrées sans élargissement", async () => {
  const s = setup()
  assert.deepEqual((await listAthleteLicences({ athleteId: "0001" }, { role: "ligue", ligueId: "G1" }, s.deps)).licences, [])
  s.data.EQUIPES = []
  assert.deepEqual((await getAthleteLicenceEligibility({ mode: "ATHLETE", athleteId: "0001", seasonId: "S" }, { role: "federal" }, s.deps)).candidates, [])
})
