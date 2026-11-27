import test from "node:test"
import assert from "node:assert/strict"
import { buildClubActors, loadClubActors } from "../lib/club-actors"
import { buildTerritorialProfile } from "../lib/territorial-profile"
import type { SheetRow } from "../lib/google-sheets"
const relation = { id_athlete: "0001", id_equipe: "00101", id_statut_affiliation: "SAF001", date_debut: "2026-01-01", date_fin: "" }
const identity = { id_athlete: "0001", nom_complet: "Personne synthétique", id_sexe: "SEX002", statut: "ACTIF", telephone: "", email: "", numero_passeport: "SECRET-FIXTURE" }
test("effectifs : équipes réelles, personnes uniques, périodes et projection privée", () => {
  const rows = [relation, {...relation}, {...relation,id_equipe:"OTHER"}, {...relation,id_athlete:"absent"}, {...relation,date_debut:"2027-01-01"}, {...relation,date_fin:"2025-01-01"}, {...relation,date_debut:""}, {...relation,id_statut_affiliation:"SAF002"}]
  const result = buildClubActors("001",new Set(["00101"]),{ATHLETE_AFFILIATIONS:rows},{ATHLETES:[identity]}, {}, "2026-11-25")
  assert.equal(result.groups.athletes.length,1);assert.equal(result.groups.athletes[0].id,"0001");assert.equal(result.groups.athletes[0].sexe,"Féminin")
  assert.equal(result.ignored,3);assert.deepEqual(result.kpis,{total:1,athletes:1,staff:0,active:1});assert.ok(!JSON.stringify(result).includes("SECRET-FIXTURE"))
  for (const [id_sexe, expected] of [["SEX099","Autre"],["","Non renseigné"]]) {
    const sex = buildClubActors("001",new Set(["00101"]),{ATHLETE_AFFILIATIONS:[relation]},{ATHLETES:[{...identity,id_sexe}]},{},"2026-11-25")
    assert.equal(sex.groups.athletes[0].sexe,expected)
  }
})
test("officiels : clé composée, fonctions multiples, statut acteur distinct et doublons ambigus", () => {
  const base={id_officiel:"0001",id_type_entite:"STR003",id_entite:"001",id_statut_affiliation:"SAF001",date_debut:"2020-01-01"}
  const result=buildClubActors("001",new Set(),{OFFICIELS_AFFILIATIONS:[{...base,id_fonction:"F1"},{...base,id_fonction:"F2"},{...base,id_type_entite:"STR001"},{...base,id_entite:"OTHER"}]},{OFFICIELS:[{id_officiel:"0001",nom_complet:"Officiel test",statut:"INACTIF"}]},{FONCTIONS:[{id_fonction:"F1",nom_fonction:"Rôle A"},{id_fonction:"F2",nom_fonction:"Rôle B"}]},"2026-11-25")
  assert.equal(result.groups.officiels.length,1);assert.equal(result.groups.officiels[0].fonction,"Rôle A · Rôle B");assert.equal(result.kpis.active,0)
  const ambiguous=buildClubActors("001",new Set(["00101"]),{ATHLETE_AFFILIATIONS:[relation]},{ATHLETES:[identity,identity]}, {},"2026-11-25")
  assert.equal(ambiguous.groups.athletes.length,0);assert.equal(ambiguous.ignored,1)
})
test("chargeur : groupes vides sans préchargement, erreur distincte du zéro", async()=>{
  const calls:string[]=[]
  const source={batch:async({block}:{block:string})=>{calls.push(block);return {}},season:async()=>{throw Error("not expected")}}
  const empty=await loadClubActors("001",[],source as never)
  assert.equal(empty.available,true);assert.equal(empty.kpis.total,0);assert.deepEqual(calls,["affiliations"])
  const failed=await loadClubActors("001",[],{...source,batch:async()=>{throw Error("PRIVATE_PROVIDER_ERROR")}} as never)
  assert.equal(failed.available,false);assert.ok(!JSON.stringify(failed).includes("PRIVATE_PROVIDER_ERROR"))
})
test("licences : saison FEBACO, échec indépendant des effectifs, une lecture par lot",async()=>{
  const calls:string[]=[]
  const source={batch:async({block}:{block:string})=>{calls.push(block);return block==="affiliations"?{ATHLETE_AFFILIATIONS:[relation]}:block==="acteurs"?{ATHLETES:[identity]}:block==="licences"?{ATHLETE_LICENCES:[{id_athlete:"0001",id_saison:"S1",numero_licence:"00077",id_statut_licence:"STL001"}]}:{}},season:async()=>({currentSeasonId:"S1"})}
  const result=await loadClubActors("001",[{id:"00101"}],source as never)
  assert.equal(result.available,true);assert.equal(result.groups.athletes[0].licence,"00077");assert.deepEqual(calls,["affiliations","acteurs","referentiel","licences"])
  const failed=await loadClubActors("001",[{id:"00101"}],{...source,season:async()=>{throw Error("NO_SEASON")}} as never)
  assert.equal(failed.available,true);assert.equal(failed.licencesAvailable,false);assert.equal(failed.groups.athletes[0].licence,"Indisponible")
})
test("mapping Club : pseudo Entente, observations et date réelle, parents exacts",()=>{
  const data:Record<string,SheetRow[]>={LIGUES:[{id_ligue:"01",nom_ligue:"Ligue A"}],ENTENTES:[{id_entente:"0101",id_ligue:"01",nom_entente:"Entente A",pseudo_entente:"EA"}],CLUBS:[{id_club:"001",id_entente:"0101",nom_club:"Club test",observations:"Observation test",date_creation:"2001-01-01"}],EQUIPES:[]}
  const result=buildTerritorialProfile("clubs","001",data,{})
  assert.equal(result.entity.ententePseudo,"EA");assert.equal(result.entity.observation,"Observation test");assert.equal(result.entity.dateCreation,"2001-01-01");assert.equal(result.entity.ligueId,"01")
})
