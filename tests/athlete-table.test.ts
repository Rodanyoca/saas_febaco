import test from "node:test"
import assert from "node:assert/strict"
import { athleteTableFields, projectAthleteTableRow } from "../lib/athlete-table"
import { compareLicenceNumbers } from "../lib/current-season-domain"
import { filterTableRows } from "../lib/data-table-view"

test("projection explicite : champs consommés conservés, champs de fiche omis, pas de valeurs fabriquées", () => {
  const row = { id: "0001", __key: "0001-0", nomComplet: "Nom synthétique", nom_complet: "Repli", prenom: "Nom", nom: "Synthétique", avatarUrl: "", sexe: "Autre", dateNaissance: "2000-02-29", idNational: "00002", idFiba: "00003", statut: "ACTIF", licenceNumero: "00077", licenceDisplay: "00077", licenceState: "ACTIVE", licenceAmbiguous: false, telephone: "privé", email: "privé", observations: "privé" }
  assert.deepEqual(Object.keys(projectAthleteTableRow(row)), [...athleteTableFields])
  assert.equal(JSON.stringify(projectAthleteTableRow(row)).includes("privé"), false)
  assert.deepEqual(projectAthleteTableRow({ id: "0001" }), { id: "0001" })
  assert.equal(projectAthleteTableRow(row).licenceNumero, "00077")
  assert.equal(projectAthleteTableRow(row).licenceAmbiguous, false)
})
test("projection : recherche, filtres combinés et tri de licence identiques", () => {
  const rows = [
    { id: "0001", nomComplet: "Élodie", sexe: "F", statut: "ACTIF", licenceNumero: "00077", licenceDisplay: "00077", telephone: "privé" },
    { id: "1", nomComplet: "Alpha", sexe: "M", statut: "INACTIF", licenceNumero: "2", licenceDisplay: "2", telephone: "privé" },
    { id: "0002", nomComplet: "Alpha", sexe: "Autre", statut: "ACTIF", licenceNumero: "", licenceDisplay: "Licence ambiguë", telephone: "privé" },
  ]
  const projected = rows.map(projectAthleteTableRow)
  for (const direction of ["asc", "desc"] as const) assert.deepEqual([...projected].sort((a,b)=>compareLicenceNumbers(a,b,direction)), [...rows].sort((a,b)=>compareLicenceNumbers(a,b,direction)).map(projectAthleteTableRow))
  const filterCases: Record<string, string>[] = [{}, { sexe: "F" }, { sexe: "Autre", statut: "ACTIF" }]
  for (const search of ["", "00077", "0001", "alpha", "absent"]) for (const filters of filterCases) {
    const keys = ["id", "licenceDisplay", "nomComplet", "sexe", "statut"] as const
    assert.deepEqual(filterTableRows(projected,search,filters,[...keys]),filterTableRows(rows,search,filters,[...keys]).map(projectAthleteTableRow))
  }
})
