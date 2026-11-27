import test from "node:test"
import assert from "node:assert/strict"
import { build } from "esbuild"
import { createRequire } from "node:module"
import { resolve } from "node:path"
test("adaptateur réel : lot unique, colonnes conservées et snapshots refusés avant écriture",async()=>{
  const grid=[ ["id_affiliation_athlete","id_athlete","id_statut_affiliation","date_fin","inconnue"],["A1","0001","SAF001","","Préservée"] ]
  const state={grid:structuredClone(grid),writes:[] as {range:string;values:string[][]}[][],retry:[] as boolean[]}
  const shared=globalThis as typeof globalThis & {__affiliationAtomic?:typeof state};shared.__affiliationAtomic=state
  const previous=process.env.GOOGLE_SHEETS_AFFILIATIONS_ID;process.env.GOOGLE_SHEETS_AFFILIATIONS_ID="FIXTURE_ONLY"
  try{
    const result=await build({entryPoints:["lib/google-sheets.ts"],bundle:true,platform:"node",format:"cjs",packages:"external",write:false,logLevel:"silent",plugins:[{name:"fixture-google",setup(b){
      b.onResolve({filter:/^@\/lib\/(google-clients|google-request)$/},args=>({path:args.path,namespace:"fixture"}))
      b.onLoad({filter:/.*/,namespace:"fixture"},args=>({loader:"ts",contents:args.path.endsWith("google-clients")?`const client={spreadsheets:{values:{batchGet:async()=>({data:{valueRanges:[{values:globalThis.__affiliationAtomic.grid}]}}),batchUpdate:async({requestBody})=>{globalThis.__affiliationAtomic.writes.push(requestBody.data);return {data:{}}}}}};export const getSheetsReadClient=()=>client;export const getSheetsWriteClient=()=>client`:`export class GoogleRequestError extends Error{};export const getGoogleRequestConfig=()=>({timeoutMs:1000});export async function executeGoogleRequest(options){if(options.access==='write')globalThis.__affiliationAtomic.retry.push(options.idempotent);return options.run()}` }))
    }}]})
    const mod={exports:{} as {upsertSheetRowsAtomically:(input:unknown)=>Promise<void>}}
    new Function("require","module","exports",result.outputFiles[0].text)(createRequire(resolve("package.json")),mod,mod.exports)
    const changes=[{sheet:"ATHLETE_AFFILIATIONS",idHeader:"id_affiliation_athlete",values:{id_affiliation_athlete:"A1",id_statut_affiliation:"SAF002",date_fin:"2026-11-24"},expected:{id_athlete:"0001",id_statut_affiliation:"SAF001"}},{sheet:"ATHLETE_AFFILIATIONS",idHeader:"id_affiliation_athlete",values:{id_affiliation_athlete:"A2",id_athlete:"0001",id_statut_affiliation:"SAF001",date_fin:""},expected:null}]
    await mod.exports.upsertSheetRowsAtomically({block:"affiliations",rows:changes})
    assert.equal(state.writes.length,1);assert.equal(state.writes[0].length,6);assert.equal(state.writes[0].find(cell=>cell.range.endsWith("!C2"))?.values[0][0],"SAF002");assert.equal(state.writes[0].find(cell=>cell.range.endsWith("!B3"))?.values[0][0],"0001");assert.ok(state.writes[0].every(cell=>!cell.range.includes("!E")));assert.deepEqual(state.retry,[false])
    state.grid[1][2]="SAF002";await assert.rejects(()=>mod.exports.upsertSheetRowsAtomically({block:"affiliations",rows:changes}),/ECRITURE_CONCURRENTE/);assert.equal(state.writes.length,1)
    state.grid=structuredClone(grid);state.grid.push(["A2","0001","SAF001","",""]);await assert.rejects(()=>mod.exports.upsertSheetRowsAtomically({block:"affiliations",rows:changes}),/ECRITURE_CONCURRENTE/);assert.equal(state.writes.length,1)
    state.grid=structuredClone(grid);state.grid.push([...grid[1]]);await assert.rejects(()=>mod.exports.upsertSheetRowsAtomically({block:"affiliations",rows:changes}),/ECRITURE_CONCURRENTE/);assert.equal(state.writes.length,1)
    state.grid=structuredClone(grid);await mod.exports.upsertSheetRowsAtomically({block:"affiliations",rows:[{...changes[0],expected:undefined}]});assert.equal(state.writes.length,2);assert.equal(state.retry.at(-1),true)
  }finally{if(previous===undefined)delete process.env.GOOGLE_SHEETS_AFFILIATIONS_ID;else process.env.GOOGLE_SHEETS_AFFILIATIONS_ID=previous;delete shared.__affiliationAtomic}
})
