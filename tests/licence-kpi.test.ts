import test from "node:test"
import assert from "node:assert/strict"
import { athleteLicenceClubSummary } from "../lib/licences"
import { licenceKpiTotals } from "../lib/licence-kpi"
import type { readSheetRows, SheetRow } from "../lib/google-sheets"

function fixture() {
  const data:Record<string,SheetRow[]>={
    ATHLETES:[{id_athlete:"01",id_sexe:"SEX001"},{id_athlete:"02",id_sexe:"SEX002"}],
    ATHLETE_AFFILIATIONS:[{id_affiliation_athlete:"A",id_athlete:"01",id_equipe:"T",id_statut_affiliation:"SAF002",date_fin:"2020-01-01"},{id_affiliation_athlete:"B",id_athlete:"02",id_equipe:"U"}],
    EQUIPES:[{id_equipe:"T",id_club:"001"},{id_equipe:"U",id_club:"002"}],
    CLUBS:[{id_club:"001",id_entente:"E1"},{id_club:"002",id_entente:"E2"}],
    ENTENTES:[{id_entente:"E1",id_ligue:"G1"},{id_entente:"E2",id_ligue:"G2"}],
    SAISON:[{id_saison:"S",nom_saison:"2026"}],
    ATHLETE_LICENCES:[
      {id_licence:"L1",id_athlete:"01",id_affiliation_athlete:"A",id_saison:"S",id_statut_licence:"STL001",numero_licence:"00077"},
      {id_licence:"L2",id_athlete:"01",id_affiliation_athlete:"A",id_saison:"OLD",id_statut_licence:"STL002",numero_licence:"00077"},
      {id_licence:"L3",id_athlete:"02",id_affiliation_athlete:"B",id_saison:"S",id_statut_licence:"STL003"},
      {id_licence:"L4",id_athlete:"MISSING",id_affiliation_athlete:"MISSING",id_saison:"",id_statut_licence:""},
    ],
  }
  let reads=0
  const readRows:typeof readSheetRows=async p=>{reads++;return data[typeof p==="string"?p:p.sheet]||[]}
  return {data,reads:()=>reads,deps:{readRows,appendRows:async()=>{throw Error("No writes")},upsertRows:async()=>{throw Error("No writes")}}}
}
test("KPI : enregistrements historiques, numéro à vie, sexe inconnu et statut distinct de validité",async()=>{
  const f=fixture(), result=await athleteLicenceClubSummary({role:"federal"},f.deps)
  assert.deepEqual(licenceKpiTotals(result.kpiSeasons,""),{total:4,hommes:2,femmes:1,actives:1,nonActives:3})
  assert.equal(result.summary.reduce((n,r)=>n+r.actives,0),0,"Affiliation terminée : statut actif mais pas validité effective")
  assert.equal(f.reads(),10)
  assert.ok(result.seasons.some(s=>s.id==="OLD"))
  assert.equal(JSON.stringify(result.kpiSeasons).includes("00077"),false)
  assert.equal(JSON.stringify(result.kpiSeasons).includes("MISSING"),false)
  const {kpiSeasons,...previous}=result
  console.log(JSON.stringify({fixture:"4 records / 3 seasons",logicalReads:f.reads(),authorisedRows:4,kpiGroups:kpiSeasons.length,jsonBytes:Buffer.byteLength(JSON.stringify(result)),additionalJsonBytes:Buffer.byteLength(JSON.stringify(result))-Buffer.byteLength(JSON.stringify(previous)),externalCalls:0}))
})
test("KPI : saison, doublons conservés, pagination/recherche sans influence",async()=>{
  const f=fixture();f.data.ATHLETE_LICENCES.push({...f.data.ATHLETE_LICENCES[0]})
  const r=await athleteLicenceClubSummary({role:"federal"},f.deps)
  assert.equal(licenceKpiTotals(r.kpiSeasons,"S").total,3)
  assert.equal(licenceKpiTotals(r.kpiSeasons,"OLD").total,1)
  assert.equal(licenceKpiTotals(r.kpiSeasons,"absent").total,0)
  assert.equal(r.summary.filter(s=>s.seasonId==="S").reduce((n,s)=>n+s.total,0),2)
})
test("KPI : filtrage avant agrégation ligue, entente et périmètre vide",async()=>{
  const f=fixture()
  for(const scope of [{role:"ligue",ligueId:"G1"},{role:"entente",ententeId:"E1"}] as const){
    const r=await athleteLicenceClubSummary(scope,f.deps)
    assert.deepEqual(licenceKpiTotals(r.kpiSeasons,""),{total:2,hommes:2,femmes:0,actives:1,nonActives:1})
  }
  const r=await athleteLicenceClubSummary({role:"entente",ententeId:"OTHER"},f.deps)
  assert.equal(r.kpiSeasons.length,0)
})
test("KPI : vide réel et panne distincts",async()=>{
  const f=fixture();f.data.ATHLETE_LICENCES=[]
  const r=await athleteLicenceClubSummary({role:"federal"},f.deps)
  assert.deepEqual(licenceKpiTotals(r.kpiSeasons,""),{total:0,hommes:0,femmes:0,actives:0,nonActives:0})
  await assert.rejects(athleteLicenceClubSummary({role:"federal"},{...f.deps,readRows:async()=>{throw Error("Synthetic outage")}}),/Synthetic outage/)
})
test("KPI : une licence, cycles historiques sans reclassement ni modification",async()=>{
  const f=fixture();f.data.ATHLETE_LICENCES=[{...f.data.ATHLETE_LICENCES[0],id_cycle:"ADMINISTRATIF"}]
  const before=JSON.stringify(f.data)
  const r=await athleteLicenceClubSummary({role:"federal"},f.deps)
  assert.deepEqual(licenceKpiTotals(r.kpiSeasons,"S"),{total:1,hommes:1,femmes:0,actives:1,nonActives:0})
  assert.equal(JSON.stringify(f.data),before)
})
