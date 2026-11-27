import test from "node:test"
import assert from "node:assert/strict"
import { mutateAffiliation, AffiliationError } from "../lib/affiliations"
import type { SheetRow } from "../lib/google-sheets"
const old = { id_affiliation_athlete:"AFA-000001", id_athlete:"0001", id_equipe:"T1", date_debut:"2020-01-01", date_fin:"", id_statut_affiliation:"SAF001", observation:"Historique à conserver", colonne_inconnue:"Préservée" }
const input = { id_equipe:"T2", date_debut:"2026-11-25", date_fin:"", id_statut_affiliation:"SAF001", observation:"Nouvelle affiliation" }
function fixture(initial: SheetRow[] = [old], includeEnded = true) {
  let rows=structuredClone(initial),batches=0,writes=0,fail=false,afterCommit=false,failRead=false
  const deps={
    today:()=>"2026-11-25",
    readRows:async({block,sheet}:{block:string;sheet:string})=>{
      if(block==="affiliations"){if(failRead&&batches)throw Error("READ_UNAVAILABLE");return structuredClone(rows)}
      if(sheet==="STATUTS_AFFILIATION")return [{id_statut_affiliation:"SAF001",nom_statut_affiliation:"Active"},...(includeEnded?[{id_statut_affiliation:"SAF002",nom_statut_affiliation:"Terminée"}]:[])]
      if(sheet==="ATHLETES")return [{id_athlete:"0001",nom_complet:"Personne synthétique"}]
      if(sheet==="EQUIPES")return [{id_equipe:"T1",id_club:"C1"},{id_equipe:"T2",id_club:"C2"}]
      if(sheet==="CLUBS")return [{id_club:"C1",id_entente:"E1"},{id_club:"C2",id_entente:"E1"}]
      return []
    },
    writeRow:async({block,id,values}:{block:string;id:string;values:SheetRow})=>{assert.equal(block,"affiliations");writes++;rows.push({...values,id_affiliation_athlete:id});return rows.at(-1)!},
    upsertRows:async({block,rows:changes}:{block:string;rows:{sheet:string;values:SheetRow}[]})=>{assert.equal(block,"affiliations");batches++;if(fail&&!afterCommit)throw Error("PROVIDER_ERROR");const next=structuredClone(rows);for(const change of changes){assert.equal(change.sheet,"ATHLETE_AFFILIATIONS");const index=next.findIndex(row=>row.id_affiliation_athlete===change.values.id_affiliation_athlete);if(index<0)next.push(change.values);else next[index]={...next[index],...change.values}}rows=next;if(fail)throw Error("RESPONSE_LOST")},
  }
  return {deps:deps as never,get rows(){return rows},get batches(){return batches},get writes(){return writes},fail(value=true,committed=false){fail=value;afterCommit=committed},failConfirmation(value=true){failRead=value}}
}
test("nouvelle affiliation active : clôture précédente la veille, autre équipe et aucune licence",async()=>{
  const f=fixture([old,{...old,id_affiliation_athlete:"AFA-000009",id_athlete:"OTHER"}])
  const result=await mutateAffiliation("athlete","create","0001",input,undefined,f.deps)
  assert.equal(f.rows.find(row=>row.id_affiliation_athlete===old.id_affiliation_athlete)?.id_statut_affiliation,"SAF002")
  assert.equal(f.rows[0].date_fin,"2026-11-24");assert.equal(f.rows[0].colonne_inconnue,"Préservée")
  assert.equal(f.rows.filter(row=>row.id_athlete==="0001"&&row.id_statut_affiliation==="SAF001").length,1)
  assert.equal(f.rows[1].id_statut_affiliation,"SAF001");assert.equal(result.id_equipe,"T2");assert.equal(f.batches,1);assert.equal(f.writes,0)
})
test("date future, identique, antérieure et fictive : refus sans écriture",async()=>{
  for(const date_debut of ["2026-11-26","2020-01-01","2019-12-31","2026-02-30"]){const f=fixture();await assert.rejects(()=>mutateAffiliation("athlete","create","0001",{...input,date_debut},undefined,f.deps),AffiliationError);assert.equal(f.batches+f.writes,0);assert.deepEqual(f.rows,[old])}
})
test("échec groupé : aucune clôture partielle ; réponse perdue confirmée et nouvelle tentative unique",async()=>{
  const f=fixture();f.fail();await assert.rejects(()=>mutateAffiliation("athlete","create","0001",input,undefined,f.deps),AffiliationError);assert.deepEqual(f.rows,[old])
  f.fail(true,true);const result=await mutateAffiliation("athlete","create","0001",input,undefined,f.deps);f.fail(false)
  const repeat=await mutateAffiliation("athlete","create","0001",input,undefined,f.deps);assert.equal(repeat.id,result.id);assert.equal(f.rows.length,2)
})
test("mise à jour : impossible de réactiver une deuxième affiliation",async()=>{
  const f=fixture([old,{...old,id_affiliation_athlete:"AFA-000002",id_equipe:"T2",date_debut:"2018-01-01",date_fin:"2019-12-31",id_statut_affiliation:"SAF002"}])
  await assert.rejects(()=>mutateAffiliation("athlete","update","0001",{id_statut_affiliation:"SAF001"},"AFA-000002",f.deps),AffiliationError);assert.equal(f.batches+f.writes,0)
})
test("deux créations concurrentes locales : ID distincts et une seule active",async()=>{
  const f=fixture();const [a,b]=await Promise.all([mutateAffiliation("athlete","create","0001",{...input,date_debut:"2026-11-24"},undefined,f.deps),mutateAffiliation("athlete","create","0001",input,undefined,f.deps)])
  assert.notEqual(a.id,b.id);assert.equal(f.rows.filter(row=>row.id_statut_affiliation==="SAF001").length,1);assert.equal(f.rows.length,3)
  const replay=await mutateAffiliation("athlete","create","0001",{...input,date_debut:"2026-11-24"},undefined,f.deps)
  assert.equal(replay.id,a.id);assert.equal(replay.operationState,"EXISTANTE");assert.equal(f.rows.length,3)
})
test("veille calendaire bissextile et fin antérieure jamais prolongée",async()=>{
  const leap=fixture([{...old,date_debut:"2024-01-01"}]);await mutateAffiliation("athlete","create","0001",{...input,date_debut:"2024-03-01"},undefined,leap.deps);assert.equal(leap.rows[0].date_fin,"2024-02-29")
  const ended=fixture([{...old,date_fin:"2026-10-01"}]);await mutateAffiliation("athlete","create","0001",input,undefined,ended.deps);assert.equal(ended.rows[0].date_fin,"2026-10-01")
})
test("identifiant ambigu et historique chevauchant : aucun changement",async()=>{
  for(const initial of [[old,{...old,id_athlete:"OTHER"}],[old,{...old,id_affiliation_athlete:"AFA-000005",date_debut:"2025-01-01",date_fin:"2026-12-01",id_statut_affiliation:"SAF002"}]]){const f=fixture(initial);await assert.rejects(()=>mutateAffiliation("athlete","create","0001",input,undefined,f.deps),AffiliationError);assert.equal(f.batches+f.writes,0)}
})
test("statut de clôture absent : aucune écriture ; confirmation indisponible : reprise sans doublon",async()=>{
  const missing=fixture([old],false);await assert.rejects(()=>mutateAffiliation("athlete","create","0001",input,undefined,missing.deps),AffiliationError);assert.equal(missing.batches+missing.writes,0);assert.deepEqual(missing.rows,[old])
  const f=fixture();f.failConfirmation();await assert.rejects(()=>mutateAffiliation("athlete","create","0001",input,undefined,f.deps),(error:unknown)=>error instanceof AffiliationError&&error.code==="ECRITURE_NON_CONFIRMEE");assert.equal(f.rows.length,2);f.failConfirmation(false);await mutateAffiliation("athlete","create","0001",input,undefined,f.deps);assert.equal(f.rows.length,2);assert.equal(f.batches,1)
})
