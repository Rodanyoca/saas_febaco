import test from "node:test"
import assert from "node:assert/strict"
import { build } from "esbuild"
import { createRequire } from "node:module"
import { resolve } from "node:path"
import { NextRequest } from "next/server"
import { getUnavailableModule } from "../lib/module-availability"
import { countLinkedAthletes, loadTerritorialProfile } from "../lib/territorial-profile"
import { loadDashboardData } from "../lib/dashboard/data"

test("modules : chemins directs et alias, frontières exactes et services partagés préservés", () => {
  for(const path of ["/dashboard/competitions/C1", "/api/competitions/C1/participants", "/api/competitions-unites", "/equipes-nationales/N1", "/api/equipe-nationale-resultats", "/dashboard/documents/D1", "/api/activities", "/dashboard/parametres"])assert.ok(getUnavailableModule(path),path)
  for(const path of ["/dashboard/athletes", "/api/affiliations/athlete", "/api/licences", "/api/dashboard", "/dashboard/competitions-autre-inexistant"])assert.equal(getUnavailableModule(path),undefined,path)
})

test("KPI entente : personnes uniques, affiliations effectives, aucune confusion de parents ou de zéros", async () => {
  const calls: {sheet:string;range?:string}[] = []
  const structure = {LIGUES:[{id_ligue:"01",nom_ligue:"Parent"}],ENTENTES:[{id_entente:"001",id_ligue:"01"}],CLUBS:[{id_club:"C1",id_entente:"001"},{id_club:"C2",id_entente:"autre"}],EQUIPES:[{id_equipe:"T1",id_club:"C1"},{id_equipe:"T2",id_club:"C1"},{id_equipe:"T3",id_club:"C2"}]}
  const affiliation=(id:string,team="T1",start="2000-01-01",end="",status="SAF001")=>({id_athlete:id,id_equipe:team,date_debut:start,date_fin:end,id_statut_affiliation:status})
  let failed=false
  const source={batch:async({block}:{block:string})=>block==="structure"?structure:{},read:async({sheet,range}:{sheet:string;range?:string})=>{
    calls.push({sheet,range});if(sheet==="ATHLETES"){if(failed)throw Error("offline");return [{id_athlete:"01"},{id_athlete:"1"},{id_athlete:"B"},{id_athlete:"C"}]}
    if(sheet==="ATHLETE_AFFILIATIONS")return [affiliation("01"),affiliation("01","T2"),affiliation("1"),affiliation("B","T3"),affiliation("C","T1","2099-01-01"),affiliation("B","T1","2000-01-01","2001-01-01"),affiliation("C","T1","2000-01-01","","SAF002"),affiliation("absent")]
    return []
  }}
  const profile=await loadTerritorialProfile("ententes","001",source as never)
  assert.equal(profile.athleteCount,2)
  assert.deepEqual(calls.find(call=>call.sheet==="ATHLETES"),{sheet:"ATHLETES",range:"A:A"})
  failed=true;assert.equal((await loadTerritorialProfile("ententes","001",source as never)).athleteCount,null)
  assert.equal(countLinkedAthletes(new Set(["01","1"]),[{id_athlete:"01"},{id_athlete:"1"}]),2)
  assert.throws(()=>countLinkedAthletes(new Set(["01"]),[{id_athlete:"01"},{id_athlete:"01"}]))
  assert.throws(()=>countLinkedAthletes(new Set(["01"]),[{nom:"Colonne déplacée"}]))
})

test("dashboard : aucun chargement des quatre blocs indisponibles", async () => {
  const blocks:string[]=[]
  const result=await loadDashboardData({batch:async({block}:{block:string})=>{blocks.push(block);return {}}} as never)
  assert.ok(!blocks.some(block=>["competitions","equipeNationale","activities","documents"].includes(block)))
  assert.deepEqual(result.errors,[])
  assert.deepEqual(result.competitions,[])
  assert.ok(blocks.includes("acteurs")&&blocks.includes("licences"))
})

test("proxy et garde réels : authentification/droits avant indisponibilité, aucun handler métier lancé", async () => {
  const user={idUser:"U",typeUser:"ADMIN",estSuperAdmin:true,statut:"ACTIF",sessionVersion:1}
  const state={ok:true,user,grants:[] as unknown[],scopeCalls:0}
  const virtual:Record<string,string>={
    "@/lib/auth/session-resolution":"export async function resolveSession(){const s=globalThis.__ententeNav;return s.ok?{ok:true,user:s.user,requiresActivation:false}:{ok:false,reason:'SESSION_REVOKED'}}",
    "@/lib/auth/config":"export function sessionSecret(){return 'synthetic-only'}",
    "@/lib/users/data":"export async function getUserById(){return null};export async function getAuthorizationsForUser(){return globalThis.__ententeNav.grants}",
    "../users/data":"export async function getAuthorizationsForUser(){return globalThis.__ententeNav.grants}",
    "../auth-session":"export async function getResolvedSession(){const s=globalThis.__ententeNav;return s.ok?{user:s.user,requiresActivation:false}:null}",
    "../users/google-adapter":"export function createGoogleUsersSheetsAdapter(){return {}}",
    "./scope-source":"export async function loadScopeIndex(){globalThis.__ententeNav.scopeCalls++;return null}",
    "../audit/logger":"export async function writeAudit(){}",
  }
  const compiled=await build({stdin:{contents:'export {proxy} from "./proxy";export {protectedRoute} from "./lib/auth/guard";export {AUTH_COOKIE_NAME} from "./lib/auth-constants";',resolveDir:process.cwd(),loader:"ts"},bundle:true,write:false,platform:"node",format:"cjs",packages:"external",plugins:[{name:"fixtures",setup(b){b.onResolve({filter:/.*/},a=>a.path in virtual?{path:a.path,namespace:"fixture"}:undefined);b.onLoad({filter:/.*/,namespace:"fixture"},a=>({contents:virtual[a.path],loader:"js",resolveDir:process.cwd()}))}}]})
  const global=globalThis as typeof globalThis&{__ententeNav?:typeof state};global.__ententeNav=state
  const mod={exports:{} as {proxy:(r:NextRequest)=>Promise<Response>;protectedRoute:(fn:()=>Response)=>(r:Request)=>Promise<Response>;AUTH_COOKIE_NAME:string}}
  try{
    new Function("require","module","exports",compiled.outputFiles[0].text)(createRequire(resolve("package.json")),mod,mod.exports)
    const request=(path:string,method="GET",session=true)=>new NextRequest("https://febaco.invalid"+path,{method,headers:{origin:"https://febaco.invalid",...(session?{cookie:mod.exports.AUTH_COOKIE_NAME+"=fixture"}:{})}})
    assert.equal((await mod.exports.proxy(request("/dashboard/competitions", "GET",false))).headers.get("location"),"https://febaco.invalid/login")
    const page=await mod.exports.proxy(request("/dashboard/competitions/C1"));assert.ok(page.headers.get("x-middleware-rewrite")?.includes("/dashboard/bientot-disponible?module=competitions"))
    for(const method of ["GET","POST","PUT","DELETE"])assert.equal((await mod.exports.proxy(request("/api/competitions/C1",method))).status,503)
    let executed=0;const handler=mod.exports.protectedRoute(()=>{executed++;return Response.json({})})
    assert.equal((await handler(request("/api/competitions"))).status,503);assert.equal(executed,0);assert.equal(state.scopeCalls,0)
    state.user={...user,estSuperAdmin:false};assert.equal((await handler(request("/api/competitions"))).status,403)
    state.ok=false;assert.equal((await handler(request("/api/competitions"))).status,401)
  }finally{delete global.__ententeNav}
})
