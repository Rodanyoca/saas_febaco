import test from "node:test"
import assert from "node:assert/strict"
import { build } from "esbuild"
import { createRequire } from "node:module"
import { resolve } from "node:path"
import { loadDashboardSummary } from "../lib/dashboard/data"
import { buildScopeIndex } from "../lib/auth/territorial-scope"
import { withDataScope, scopeReadRows } from "../lib/auth/data-context"
import type { SheetRow } from "../lib/google-sheets"

const records: Record<string, Record<string, SheetRow[]>> = {
  structure: {LIGUES:[{id_ligue:"01",nom_ligue:"Ligue privée",statut:"ACTIF"}],ENTENTES:[{id_entente:"001",id_ligue:"01",nom_entente:"Entente privée",statut:"INACTIF"}],CLUBS:[{id_club:"C1",id_entente:"001",nom_club:"Club privé",statut:"ACTIF"}],EQUIPES:[{id_equipe:"T1",id_club:"C1",nom_equipe:"Équipe privée",statut:"INACTIF"}]},
  acteurs: {ATHLETES:[{id_athlete:"0001",nom_complet:"Nom personnel confidentiel",id_sexe:"SEX002",statut:"ACTIF",email:"private@example.invalid",numero_passeport:"PASSPORT-PRIVATE"},{id_athlete:"0002",nom_complet:"Personne 2",id_sexe:"SEX099",statut:"INACTIF"},{id_athlete:"",nom_complet:"Ligne incomplète"}],AUTRES:[{id_autre_acteur:"A1",nom_complet:"Autre personne",id_sexe:"SEX001",statut:"ACTIF"}]},
  affiliations:{ATHLETE_AFFILIATIONS:Array.from({length:125},()=>({id_athlete:"0001",id_equipe:"T1",id_statut_affiliation:"SAF001"})),OFFICIELS_AFFILIATIONS:[{id_statut_affiliation:"SAF002"}]},
  licences:{ATHLETE_LICENCES:[{id_licence:"L1",id_athlete:"0001",numero_licence:"NUMBER-PRIVATE",id_statut_licence:"STL001"}],ACTEURS_LICENCES:[{id_licence:"L2",id_type_acteur:"TAC002",id_statut_licence:"STL001",date_fin_validite:"2000-01-01"}]},
  referentiel:{STATUTS_AFFILIATION:[{id_statut_affiliation:"SAF001",nom_statut_affiliation:"ACTIVE"},{id_statut_affiliation:"SAF002",nom_statut_affiliation:"INACTIVE"}],STATUT_LICENCE:[{id_statut_licence:"STL001",nom_statut_licence:"ACTIVE"}]},
}
function fixture(failed: string[] = [], empty = false) {
  const calls:{block:string;sheets:string[]}[]=[]
  return {calls,deps:{batch:async({block,sheets}:{block:string;sheets:string[]})=>{calls.push({block,sheets});if(failed.includes(block))throw Error("PROVIDER_PRIVATE_ERROR");return empty?{}:records[block]||{}}} as never}
}

test("synthèse : modèle FEBACO, comptes globaux et réponse sans fiches personnelles", async()=>{
  const f=fixture(),summary=await loadDashboardSummary(f.deps)
  assert.deepEqual(summary.totals,{structures:4,actors:3,affiliations:126,licences:2})
  assert.deepEqual(summary.territorialRows.map(row=>row.label),["Ligues","Ententes","Clubs","Équipes"])
  assert.equal(summary.actorRows.length,6)
  assert.deepEqual(summary.actorRows[0],{label:"Athlètes",total:2,men:0,women:1,active:1,inactive:1})
  assert.equal(summary.actorRows.at(-1)?.total,1)
  assert.equal(summary.affiliationSummary?.active,125)
  assert.equal(summary.licenceSummary?.active,1);assert.equal(summary.licenceSummary?.expired,1)
  assert.equal(f.calls.length,5);assert.equal(new Set(f.calls.map(call=>call.block)).size,5)
  assert.deepEqual(f.calls.find(call=>call.block==="referentiel")?.sheets,["STATUTS_AFFILIATION","STATUT_LICENCE"])
  const payload=JSON.stringify(summary)
  for(const value of ["Nom personnel","private@example", "PASSPORT-PRIVATE", "NUMBER-PRIVATE", "Ligue privée", "0001"])assert.ok(!payload.includes(value),value)
})

test("source absente ≠ source vide ; dépendances des référentiels et erreur totale", async()=>{
  const partial=await loadDashboardSummary(fixture(["acteurs"]).deps)
  assert.equal(partial.totals.actors,null);assert.deepEqual(partial.actorRows,[]);assert.equal(partial.totals.structures,4)
  assert.ok(!JSON.stringify(partial).includes("PROVIDER_PRIVATE_ERROR"))
  const refs=await loadDashboardSummary(fixture(["referentiel"]).deps)
  assert.equal(refs.affiliationSummary,null);assert.equal(refs.licenceSummary,null);assert.equal(refs.totals.actors,3)
  const empty=await loadDashboardSummary(fixture([],true).deps)
  assert.equal(empty.totals.actors,0);assert.equal(empty.totals.structures,0);assert.deepEqual(empty.errors,[])
  await assert.rejects(()=>loadDashboardSummary(fixture(["structure","acteurs","affiliations","licences","referentiel"]).deps),/Aucune source/)
})

test("les lecteurs bornés conservent le périmètre territorial avant agrégation", async()=>{
  const source=structuredClone(records)
  source.structure.LIGUES.push({id_ligue:"02",nom_ligue:"Étrangère"});source.structure.ENTENTES.push({id_entente:"002",id_ligue:"02",nom_entente:"Étrangère"});source.structure.CLUBS.push({id_club:"C2",id_entente:"002",nom_club:"Étranger"});source.structure.EQUIPES.push({id_equipe:"T2",id_club:"C2",nom_equipe:"Étrangère"})
  source.acteurs.ATHLETES.push({id_athlete:"FOREIGN",nom_complet:"Étranger",id_sexe:"SEX001",statut:"ACTIF"});source.affiliations.ATHLETE_AFFILIATIONS.push({id_athlete:"FOREIGN",id_equipe:"T2",id_statut_affiliation:"SAF001"})
  const scope=buildScopeIndex({idLigue:"01"},{...source.structure,...source.affiliations})
  const deps={batch:async({block}:{block:string})=>Object.fromEntries(Object.entries(source[block]||{}).map(([sheet,rows])=>[sheet,scopeReadRows(sheet,rows)]))}
  const summary=await withDataScope(scope,()=>loadDashboardSummary(deps as never,{role:"ligue",ligueId:"01",email:"fixture@example.invalid"}))
  assert.equal(summary.totals.structures,4);assert.equal(summary.actorRows[0].total,1)
  assert.equal(summary.totals.affiliations,125)
})

test("API : session requise, vue agrégée explicite et contrat historique conservé", async()=>{
  const state={user:{role:"federal"} as object|null,summary:0,legacy:0}
  const virtual:Record<string,string>={
    "@/lib/auth/guard":"export const protectedRoute=handler=>handler",
    "@/lib/auth-session":"export async function getSessionUser(){return globalThis.__dashboardSummary.user}",
    "@/lib/dashboard/data":"export async function loadDashboardSummary(){globalThis.__dashboardSummary.summary++;return {view:'summary'}};export async function loadDashboardData(){globalThis.__dashboardSummary.legacy++;return {legacy:true}}",
  }
  const compiled=await build({entryPoints:[resolve("app/api/dashboard/route.ts")],bundle:true,write:false,platform:"node",format:"cjs",packages:"external",plugins:[{name:"fixture",setup(b){b.onResolve({filter:/.*/},a=>a.path in virtual?{path:a.path,namespace:"fixture"}:undefined);b.onLoad({filter:/.*/,namespace:"fixture"},a=>({contents:virtual[a.path],loader:"js"}))}}]})
  const globals=globalThis as typeof globalThis&{__dashboardSummary?:typeof state};globals.__dashboardSummary=state
  try{const mod={exports:{} as {GET:(r:Request)=>Promise<Response>}};new Function("require","module","exports",compiled.outputFiles[0].text)(createRequire(resolve("package.json")),mod,mod.exports)
    const request=(query="")=>new Request("https://febaco.invalid/api/dashboard"+query)
    assert.deepEqual(await(await mod.exports.GET(request("?view=summary"))).json(),{view:"summary"})
    assert.deepEqual(await(await mod.exports.GET(request())).json(),{legacy:true})
    assert.deepEqual([state.summary,state.legacy],[1,1]);state.user=null;assert.equal((await mod.exports.GET(request("?view=summary"))).status,401);assert.deepEqual([state.summary,state.legacy],[1,1])
  }finally{delete globals.__dashboardSummary}
})
