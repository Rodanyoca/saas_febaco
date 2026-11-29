import test from "node:test"
import assert from "node:assert/strict"
import { summarizeDashboardLicences } from "../lib/dashboard/affiliation-summary"

test("dashboard licences : une résolution de statut par ligne pour total et familles",()=>{
  let reads=0
  const row={id_type_acteur:"TAC002",date_fin_validite:"",get id_statut_licence(){reads++;return "A"}}
  const result=summarizeDashboardLicences([row],[row],[{id_statut_licence:"A",nom_statut_licence:"ACTIVE"}],"2026-11-29")
  assert.equal(result.total,2);assert.equal(result.active,2)
  assert.equal(result.families[0].active,1);assert.equal(result.families[1].active,1)
  assert.equal(reads,2,"Ne pas relire le statut pour chaque sous-total et chaque famille")
})
