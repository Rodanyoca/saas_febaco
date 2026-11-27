import test from "node:test"
import assert from "node:assert/strict"
import { buildTerritorialProfile, loadTerritorialProfile, loadStructureContacts } from "../lib/territorial-profile"
import { mutateTerritorial, validateTerritorialInput } from "../lib/territorial"
import { TerritorialSavedError, saveTerritorialEntityAndReload } from "../lib/territorial-client"
import { filterTableRows, tablePage } from "../lib/data-table-view"
import { buildScopeIndex, filterTerritorialRows } from "../lib/auth/territorial-scope"
import type { SheetRow, readSheetRows, readSheetRowsBatch, writeSheetRowByHeaders } from "../lib/google-sheets"

const rows: Record<string, SheetRow[]> = {
  LIGUES: [{ id_ligue: "01", nom_ligue: "Même nom", id_province: "P1", statut: "INACTIF" }, { id_ligue: "1", nom_ligue: "Même nom", statut: "ACTIF" }],
  ENTENTES: [{ id_entente: "0101", nom_entente: "Entente A", id_ligue: "01", id_ville: "V1" }, { id_entente: "0102", nom_entente: "Entente B", id_ligue: "01", id_ville: "V2" }, { id_entente: "101", nom_entente: "Étrangère", id_ligue: "1" }],
  CLUBS: [{ id_club: "01", nom_club: "Club A", id_entente: "0101", id_sexe: "S1" }, { id_club: "02", nom_club: "Club B", id_entente: "0102" }, { id_club: "03", nom_club: "Étranger", id_entente: "101", id_ligue: "01" }, { id_club: "04", nom_club: "Orphelin", id_entente: "inconnue" }],
  EQUIPES: [{ id_equipe: "0101", nom_equipe: "Équipe A", id_club: "01" }, { id_equipe: "0201", nom_equipe: "Équipe B", id_club: "02" }, { id_equipe: "0301", nom_equipe: "Équipe étrangère", id_club: "03" }],
}
const refs = { VILLES: [{ id_ville: "V1", nom_ville: "Ville A" }, { id_ville: "V2", nom_ville: "Ville B" }], SEXES: [{ id_sexe: "S1", nom_sexe: "Féminin" }] }

test("ligue : zéros, homonymes et liens historiques ne mélangent jamais les enfants", () => {
  const p = buildTerritorialProfile("ligues", "01", rows, refs)
  assert.deepEqual(p.ententes.map(r => r.id), ["0101", "0102"])
  assert.deepEqual(p.clubs.map(r => r.id), ["01", "02"])
  assert.deepEqual(p.equipes.map(r => r.id), ["0101", "0201"])
  assert.equal(p.entity.statut, "INACTIF")
  assert.equal(p.relatedCities, "Ville A, Ville B")
  assert.equal(p.clubs[0].equipeCount, "1")
})
test("entente, club vide, parent absent et référence sexe", () => {
  assert.deepEqual(buildTerritorialProfile("ententes", "0101", rows, refs).clubs.map(r => r.id), ["01"])
  const club = buildTerritorialProfile("clubs", "01", rows, refs)
  assert.equal(club.ligue?.id, "01"); assert.equal(club.entente?.id, "0101"); assert.equal(club.entity.version, "Féminin")
  const orphan = buildTerritorialProfile("clubs", "04", rows, refs)
  assert.equal(orphan.entente, null); assert.equal(orphan.ligue, null); assert.equal(orphan.equipes.length, 0)
  assert.match(orphan.entity.entente, /introuvable/)
})
test("identifiant dupliqué : refus explicite sans choisir arbitrairement une structure", () => {
  assert.throws(() => buildTerritorialProfile("ligues", "01", { ...rows, LIGUES: [...rows.LIGUES, rows.LIGUES[0]] }, refs), /ambigu/)
})
test("la lecture ciblée refuse hors périmètre avant contacts ou acteurs et préserve les erreurs", async () => {
  const calls: string[] = []
  const source = { read: (async () => { calls.push("actor/contact"); return [] }) as typeof readSheetRows, batch: (async ({ block }: { block: string }) => { calls.push(block); return rows }) as typeof readSheetRowsBatch }
  await assert.rejects(loadTerritorialProfile("clubs", "absent", source), /introuvable/)
  assert.deepEqual(calls, ["structure"])
  source.batch = (async () => { throw new Error("network") }) as typeof readSheetRowsBatch
  await assert.rejects(loadTerritorialProfile("clubs", "01", source), /network/)
})
test("contacts : clé composée, plusieurs personnes, coordonnées manquantes, famille et ambiguïté", async () => {
  const contact = (type: string, person: string): SheetRow => ({ id_type_structure: type, id_entite: "01", id_type_acteur: "T1", id_acteur: person, fonction_contact: "Responsable", est_contact_principal: "FALSE", statut: "ACTIF" })
  const calls: string[] = []
  const source = {
    read: (async ({ sheet }: { sheet: string }) => sheet === "PERSONNES_CONTACT_ENTITES" ? [contact("STR001", "P1"), contact("STR001", "P2"), contact("STR003", "P3")] : [{ id_type_acteur: "T1", source_donnees: "OFFICIELS" }]) as typeof readSheetRows,
    batch: (async ({ sheets }: { sheets: readonly string[] }) => { calls.push(...sheets); return { OFFICIELS: [{ id_officiel: "P1", nom_complet: "Personne A", telephone: "", email: "" }, { id_officiel: "P2", nom_complet: "Personne B", telephone: "000", email: "b@example.invalid" }, { id_officiel: "P3", nom_complet: "Autre structure", telephone: "", email: "" }] } }) as typeof readSheetRowsBatch,
  }
  const contacts = await loadStructureContacts("ligues", "01", source)
  assert.equal(contacts.length, 2); assert.equal(contacts[0].telephone, "Non renseigné"); assert.equal(contacts[0].email, "Non renseigné")
  assert.deepEqual(calls, ["OFFICIELS"])
  assert.equal((await loadStructureContacts("clubs", "01", source))[0].nom, "Autre structure")
  assert.equal((await loadStructureContacts("ententes", "01", source)).length, 0)
})
test("schéma contacts indisponible ne devient pas un faux vide", async () => {
  const source = { batch: (async ({ block }: { block: string }) => block === "structure" ? rows : refs) as typeof readSheetRowsBatch, read: (async () => [{ id_entite: "01" }]) as typeof readSheetRows }
  const profile = await loadTerritorialProfile("ligues", "01", source)
  assert.equal(profile.contactsAvailable, false)
  assert.equal(profile.entity.id, "01")
})
test("feuille contacts sans en-têtes : indisponible même sans aucune ligne métier", async () => {
  const source = { batch: (async ({ block }: { block: string }) => block === "structure" ? rows : refs) as typeof readSheetRowsBatch, read: (async () => []) as typeof readSheetRows, contacts: async () => [] }
  const profile = await loadTerritorialProfile("ligues", "01", source)
  assert.equal(profile.contactsAvailable, false)
})
test("mutations ligue : clé année normalisée réellement transmise et ID stable", async () => {
  const writes: Parameters<typeof writeSheetRowByHeaders>[0][] = []
  const deps = { read: (async ({ sheet }: { sheet: string }) => rows[sheet] || []) as typeof readSheetRows, write: (async (input: Parameters<typeof writeSheetRowByHeaders>[0]) => { writes.push(input); return { [input.idHeader]: input.id, ...input.values } }) as typeof writeSheetRowByHeaders }
  await mutateTerritorial("ligues", "update", { nom_ligue: "Nouveau nom", id_province: "P1", statut: "ACTIF", année_creation: "2000", date_affiliation_ligue: "29/02/2024" }, "01", deps)
  assert.equal(writes[0].id, "01"); assert.equal(writes[0].values.annee_creation, "2000"); assert(!("année_creation" in writes[0].values))
  assert.equal(writes[0].values.date_affiliation_ligue, "2024-02-29")
  assert(validateTerritorialInput("ligues", { date_affiliation_ligue: "31/02/2026" }).errors.date_affiliation_ligue)
  assert(validateTerritorialInput("ligues", { date_affiliation_ligue: "abc01012026" }).errors.date_affiliation_ligue)
})
test("entente avec clubs : parent immuable, aucune écriture sur refus", async () => {
  let writes = 0
  const deps = { read: (async ({ sheet }: { sheet: string }) => rows[sheet] || []) as typeof readSheetRows, write: (async () => { writes++; return {} }) as typeof writeSheetRowByHeaders }
  await assert.rejects(mutateTerritorial("ententes", "update", { nom_entente: "Entente A", id_ligue: "1", statut: "ACTIF" }, "0101", deps), /ne peut pas changer/)
  assert.equal(writes, 0)
})
test("écriture confirmée puis lecture perdue : résultat distinct, pas d'incitation à recréer", async () => {
  let posts = 0
  const fetcher: typeof fetch = async (_url, init) => { if (init?.method === "POST") { posts++; return Response.json({ entity: { id: "01" } }) } throw new Error("offline") }
  await assert.rejects(saveTerritorialEntityAndReload(fetcher, "/api/ligues", "ligues", "POST", {}), error => error instanceof TerritorialSavedError && error.entity.id === "01")
  assert.equal(posts, 1)
})
test("table : filtres combinés, recherche et borne après changement de volume", () => {
  const data = [{ id: "01", nom: "Alpha", statut: "ACTIF", ligue: "L1" }, { id: "02", nom: "Beta", statut: "ACTIF", ligue: "L2" }]
  assert.deepEqual(filterTableRows(data, "ALP", { ligue: "L1", statut: "ACTIF" }), [data[0]])
  assert.equal(filterTableRows(data, "", { ligue: "L2", statut: "INACTIF" }).length, 0)
  assert.equal(tablePage(8, 1, 10).page, 1); assert.equal(tablePage(8, 0, 10).totalPages, 1)
})
test("sécurité : hiérarchie et contacts après cible restreinte, zéros préservés", () => {
  const scope = buildScopeIndex({ idLigue: "01", idEntente: "0101" }, rows)
  const scoped = Object.fromEntries(Object.entries(rows).map(([sheet, data]) => [sheet, filterTerritorialRows(sheet, data, scope)]))
  assert.deepEqual(buildTerritorialProfile("ententes", "0101", scoped, refs).clubs.map(r => r.id), ["01"])
  assert.throws(() => buildTerritorialProfile("clubs", "03", scoped, refs), /introuvable/)
})
