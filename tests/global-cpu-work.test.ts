import test from "node:test"
import assert from "node:assert/strict"
import { loadClubActors } from "../lib/club-actors"
import { athleteLicenceClubSummary } from "../lib/licences"
import { compareLicenceNumbers } from "../lib/current-season-domain"

test("club licences: an unrelated holder is never indexed or presented", async () => {
  let unrelatedNumberReads = 0
  const batch = async ({block}: {block:string}) => block === "affiliations"
    ? {ATHLETE_AFFILIATIONS:[{id_athlete:"0001",id_equipe:"T",date_debut:"2020-01-01",id_statut_affiliation:"SAF001"}]}
    : block === "acteurs" ? {ATHLETES:[{id_athlete:"0001",nom_complet:"Fixture",statut:"ACTIF"}]}
    : block === "licences" ? {ATHLETE_LICENCES:[
      {id_athlete:"0001",id_saison:"S",id_statut_licence:"STL001",numero_licence:"0007"},
      {id_athlete:"1",id_saison:"S",id_statut_licence:"STL001",get numero_licence(){unrelatedNumberReads++;return "7"}},
    ]} : {}
  const result = await loadClubActors("C",[{id:"T"}],{batch,season:async()=>({currentSeasonId:"S"})} as never)
  assert.equal(result.groups.athletes[0].licence,"0007")
  assert.equal(unrelatedNumberReads,0)
})

test("club summary: successive renewals validate their common affiliation once per request", async () => {
  let dateReads = 0
  const data: Record<string,any[]> = {
    ATHLETE_LICENCES:Array.from({length:8},(_,i)=>({id_licence:`L${i}`,id_athlete:"0001",id_affiliation_athlete:"F",id_saison:`S${i}`,id_statut_licence:"STL001"})),
    ATHLETE_AFFILIATIONS:[{id_affiliation_athlete:"F",id_athlete:"0001",id_equipe:"T",id_statut_affiliation:"SAF001",get date_debut(){dateReads++;return "2020-01-01"}}],
    ATHLETES:[{id_athlete:"0001",nom_complet:"Fixture"}],EQUIPES:[{id_equipe:"T",id_club:"C"}],CLUBS:[{id_club:"C"}],
  }
  const deps={readRows:async({sheet}:{sheet:string})=>data[sheet]||[]}
  const result=await athleteLicenceClubSummary({role:"federal"},deps as never)
  assert.equal(result.summary.length,8)
  assert.equal(result.summary.reduce((n,row)=>n+row.actives,0),8)
  assert.equal(dateReads,1)
  await athleteLicenceClubSummary({role:"federal"},deps as never)
  assert.equal(dateReads,2,"Validity cache is request-local")
})

test("shared licence sorting preserves French numeric order, missing values and ties", () => {
  const clean=(v:unknown)=>String(v??"").trim()
  const rows=Array.from({length:128},(_,i)=>({id:`ID${i}`,nomComplet:["Élodie","Elodie","Zèbre","école"][i%4],licenceNumero:["0002","2","10","", "A12","a2"][i%6]}))
  for(const direction of ["asc","desc"] as const) {
    const legacy=(a:typeof rows[number],b:typeof rows[number])=>{
      const left=clean(a.licenceNumero),right=clean(b.licenceNumero)
      if(!left||!right){if(left)return -1;if(right)return 1}
      const comparison=left.localeCompare(right,"fr",{numeric:true,sensitivity:"base"})
      return (direction==="desc"?-comparison:comparison)||clean(a.nomComplet).localeCompare(clean(b.nomComplet),"fr",{sensitivity:"base"})||a.id.localeCompare(b.id)
    }
    assert.deepEqual([...rows].sort((a,b)=>compareLicenceNumbers(a,b,direction)),[...rows].sort(legacy))
  }
})
