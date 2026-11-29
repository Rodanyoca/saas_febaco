import test from "node:test"
import assert from "node:assert/strict"
import { athleteLicenceClubSummary } from "../lib/licences"
import type { readSheetRows, SheetRow } from "../lib/google-sheets"

function setup() {
  let unusedLicenceFields = 0
  const data: Record<string, SheetRow[]> = {
    ATHLETES: [{ id_athlete: "0001", nom_complet: "Synthétique", id_sexe: "SEX001" }],
    ATHLETE_AFFILIATIONS: [{ id_affiliation_athlete: "A", id_athlete: "0001", id_equipe: "T", date_debut: "2020-01-01", id_statut_affiliation: "SAF001" }],
    ATHLETE_LICENCES: [{ id_licence: "L", id_athlete: "0001", id_affiliation_athlete: "A", id_saison: "S", date_delivrance: "2026-01-02", id_statut_licence: "STL001", get observations() { unusedLicenceFields++; return "Privé" }, get numero_licence() { unusedLicenceFields++; return "00077" } }],
    EQUIPES: [{ id_equipe: "T", id_club: "0002" }], CLUBS: [{ id_club: "0002", nom_club: "Club synthétique", id_entente: "E" }, { id_club: "0003", nom_club: "Sans équipe", id_entente: "E" }],
    ENTENTES: [{ id_entente: "E", id_ligue: "G" }], SAISON: [{ id_saison: "S", nom_saison: "2026" }],
  }
  const reads: string[] = []
  const readRows: typeof readSheetRows = async params => { const sheet = typeof params === "string" ? params : params.sheet; reads.push(sheet); return data[sheet] || [] }
  return { data, reads, unused: () => unusedLicenceFields, deps: { readRows, appendRows: async () => { throw Error("No writes") }, upsertRows: async () => { throw Error("No writes") } } }
}

test("synthèse club : aucun DTO individuel, mêmes sources et aucune donnée personnelle", async () => {
  const s = setup(), summary = await athleteLicenceClubSummary({ role: "federal" }, s.deps)
  assert.equal(s.unused(), 0, "La synthèse ne doit pas lire les champs individuels inutilisés")
  assert.equal(s.reads.length, 10)
  assert.equal(summary.clubs.length, 2)
  assert.deepEqual(summary.summary, [{ clubId: "0002", seasonId: "S", total: 1, hommes: 1, femmes: 0, actives: 1, nonActives: 0 }])
  assert.equal(JSON.stringify(summary).includes("Privé"), false)
  assert.equal(JSON.stringify(summary).includes("00077"), false)
})

test("synthèse : doublon prioritaire récent, référence manquante comptée avant déduplication", async () => {
  const s = setup()
  s.data.ATHLETE_LICENCES.push({ ...s.data.ATHLETE_LICENCES[0], id_licence: "NEW", id_affiliation_athlete: "MISSING", date_delivrance: "2026-02-01" })
  s.data.ATHLETE_LICENCES.push({ ...s.data.ATHLETE_LICENCES[1], id_licence: "NEW2" })
  const summary = await athleteLicenceClubSummary({ role: "federal" }, s.deps)
  assert.equal(summary.unresolved, 2)
  assert.deepEqual(summary.summary, [{ clubId: "", seasonId: "S", total: 1, hommes: 1, femmes: 0, actives: 0, nonActives: 1 }])
})

test("synthèse : refus territorial et panne de source ne deviennent pas un succès élargi", async () => {
  const s = setup()
  const summary = await athleteLicenceClubSummary({ role: "entente", ententeId: "OTHER" }, s.deps)
  assert.deepEqual(summary.clubs, []); assert.deepEqual(summary.summary, []); assert.equal(summary.unresolved, 0)
  await assert.rejects(athleteLicenceClubSummary({ role: "federal" }, { ...s.deps, readRows: async () => { throw Error("Synthetic outage") } }), /Synthetic outage/)
})

test("synthèse : pas de calcul de dates d'affiliation pour une licence au statut non actif", async () => {
  const s=setup();let dateReads=0
  Object.defineProperty(s.data.ATHLETE_AFFILIATIONS[0],"date_debut",{get(){dateReads++;return "2020-01-01"}})
  s.data.ATHLETE_LICENCES.push({...s.data.ATHLETE_LICENCES[0],id_licence:"OLD",id_statut_licence:"STL002"})
  s.data.ATHLETE_LICENCES.push({...s.data.ATHLETE_LICENCES[0],id_licence:"SUSPENDED",id_statut_licence:"STL003"})
  const summary=await athleteLicenceClubSummary({role:"federal"},s.deps)
  assert.equal(summary.kpiSeasons[0].total,3)
  assert.equal(dateReads,1,"Seule la licence au statut actif nécessite la validité calendaire")
})
