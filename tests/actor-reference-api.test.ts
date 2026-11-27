import test from "node:test"
import assert from "node:assert/strict"
import { build } from "esbuild"
import { createRequire } from "node:module"
import { resolve } from "node:path"
test("référentiels acteur : seules les feuilles utiles, compatibilité, session et erreurs",async()=>{
  const state={authenticated:true,fail:false,calls:[] as string[][]}
  const shared=globalThis as typeof globalThis & {__actorReferenceTest?:typeof state};shared.__actorReferenceTest=state
  const result=await build({entryPoints:["app/api/acteurs/referentiels/route.ts"],bundle:true,platform:"node",format:"cjs",packages:"external",write:false,logLevel:"silent",plugins:[{name:"fixture",setup(b){
    b.onResolve({filter:/^@\/lib\/(auth\/guard|auth-session|google-sheets)$/},args=>({path:args.path,namespace:"fixture"}))
    b.onLoad({filter:/.*/,namespace:"fixture"},args=>({loader:"ts",contents:args.path.endsWith("guard")?`export const protectedRoute=handler=>handler`:args.path.endsWith("auth-session")?`export async function getSessionUser(){return globalThis.__actorReferenceTest.authenticated?{role:'federal'}:null}`:`export async function readSheetRowsBatch({sheets}){const state=globalThis.__actorReferenceTest;state.calls.push(sheets);if(state.fail)throw Error('PRIVATE_PROVIDER_ERROR');return Object.fromEntries(sheets.map(sheet=>[sheet,[{id_reference:'0001',nom_reference:'Libellé test'}]]))}` }))
  }}]})
  const mod={exports:{} as {GET:(request:Request)=>Promise<Response>}}
  new Function("require","module","exports",result.outputFiles[0].text)(createRequire(resolve("package.json")),mod,mod.exports)
  const read=(query="")=>mod.exports.GET(new Request("https://febaco.invalid/api/acteurs/referentiels"+query))
  try{
    for(const [kind,sheets] of [["athletes",["SEXES"]],["coachs",["SEXES"]],["officiels",["SEXES"]],["medecins",["SEXES","SPECIALITES_MEDECINS"]],["arbitres",["SEXES","GRADES_ARBITRES"]],["autres",["SEXES","TYPES_AUTRES_ACTEURS"]]] as const){const response=await read(`?kind=${kind}`);assert.equal(response.status,200);assert.deepEqual(state.calls.at(-1),sheets);const body=await response.json();assert.equal(body.referentiels.SEXES[0].id,"0001")}
    assert.equal((await read()).status,200);assert.deepEqual(state.calls.at(-1),["SEXES","SPECIALITES_MEDECINS","TYPES_AUTRES_ACTEURS","GRADES_ARBITRES"])
    const calls=state.calls.length;assert.equal((await read("?kind=inconnu")).status,400);assert.equal(state.calls.length,calls)
    state.authenticated=false;assert.equal((await read("?kind=athletes")).status,401);assert.equal(state.calls.length,calls)
    state.authenticated=true;state.fail=true;const failure=await read("?kind=athletes");assert.equal(failure.status,503);assert.ok(!(await failure.text()).includes("PRIVATE_PROVIDER_ERROR"))
  }finally{delete shared.__actorReferenceTest}
})
