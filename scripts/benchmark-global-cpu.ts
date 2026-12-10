// In-memory service measurements: no Google access, authentication or network timing.
import { createHash } from "node:crypto"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { pathToFileURL } from "node:url"
import path from "node:path"
import assert from "node:assert/strict"
import { build } from "esbuild"
import { createRequire } from "node:module"

const phase = process.argv[2] || "after"
const output = "docs/performance/2026-12-10-global-cpu"
const base = path.resolve(phase === "before" ? ".tmp/global-cpu-before/lib" : "lib")
const moduleAt = (name: string) => import(pathToFileURL(path.join(base, `${name}.ts`)).href)
const median = (values: number[]) => [...values].sort((a,b)=>a-b)[Math.floor(values.length/2)]

async function closedModules(dir: string) {
  const names = {licences:"licences",clubs:"club-actors",territory:"territorial-profile",dashboard:"dashboard/data",tables:"data-table-view",sheets:"google-sheets",season:"current-season-domain"}
  const compiled = await build({stdin:{resolveDir:dir,loader:"ts",contents:Object.entries(names).map(([key,file])=>`export * as ${key} from './${file}'`).join("\n")},bundle:true,write:false,platform:"node",format:"cjs",packages:"external",plugins:[{name:"closed-sdk",setup(b){
    b.onResolve({filter:/google-clients(?:\.ts)?$/},()=>({path:"closed-google",namespace:"fixture"}))
    b.onLoad({filter:/.*/,namespace:"fixture"},()=>({contents:`const closed=()=>{throw Error('Real Google access forbidden in CPU fixture')};export const getSheetsReadClient=closed,getSheetsWriteClient=closed,getDriveServiceClient=closed,getDriveUserClient=closed;`,loader:"js"}))
  }}]})
  const mod={exports:{} as Record<string,any>}
  new Function("require","module","exports",compiled.outputFiles[0].text)(createRequire(path.resolve("package.json")),mod,mod.exports)
  return mod.exports
}

async function main() {
  const modules = phase === "paired" ? await closedModules(base) : {
    licences:await moduleAt("licences"),clubs:await moduleAt("club-actors"),territory:await moduleAt("territorial-profile"),dashboard:await moduleAt("dashboard/data"),tables:await moduleAt("data-table-view"),sheets:await moduleAt("google-sheets"),season:await moduleAt("current-season-domain"),
  }
  const original = phase === "paired" ? await closedModules(path.resolve(".tmp/global-cpu-before/lib")) : null
  const results = []
  for (const size of [4096, 16384]) {
    const teamCount = size / 16, clubCount = size / 64
    const data: Record<string, any[]> = {
      LIGUES:[{id_ligue:"G",nom_ligue:"Ligue Fixture",statut:"ACTIF"}],
      ENTENTES:[{id_entente:"E",id_ligue:"G",nom_entente:"Entente Fixture",statut:"ACTIF"}],
      CLUBS:Array.from({length:clubCount},(_,i)=>({id_club:`C${i}`,id_entente:"E",nom_club:`Club ${i}`,statut:"ACTIF"})),
      EQUIPES:Array.from({length:teamCount},(_,i)=>({id_equipe:`T${i}`,id_club:`C${i%clubCount}`,nom_equipe:`Équipe ${i}`,statut:"ACTIF"})),
      ATHLETES:Array.from({length:size/4},(_,i)=>({id_athlete:`A${i}`,nom_complet:`Personne ${size-i}`,id_sexe:i%2?"SEX001":"SEX002",statut:"ACTIF"})),
      ATHLETE_AFFILIATIONS:Array.from({length:size/4},(_,i)=>({id_affiliation_athlete:`F${i}`,id_athlete:`A${i}`,id_equipe:`T${i%teamCount}`,id_statut_affiliation:"SAF001",date_debut:"2020-01-01",date_fin:""})),
      ATHLETE_LICENCES:Array.from({length:size},(_,i)=>({id_licence:`L${i}`,id_athlete:`A${i%(size/4)}`,id_affiliation_athlete:`F${i%(size/4)}`,id_saison:`S${Math.floor(i/(size/4))}`,numero_licence:`000${i%(size/4)}`,date_delivrance:"2026-01-01",id_statut_licence:"STL001"})),
      SAISON:Array.from({length:4},(_,i)=>({id_saison:`S${i}`,nom_saison:`Saison ${2023+i}`})),
      STATUT_LICENCE:[{id_statut_licence:"STL001",nom_statut_licence:"ACTIVE"}],
      STATUTS_AFFILIATION:[{id_statut_affiliation:"SAF001",nom_statut_affiliation:"ACTIF"}],
      SEXES:[{id_sexe:"SEX001",nom_sexe:"Masculin"},{id_sexe:"SEX002",nom_sexe:"Féminin"}],
    }
    const deps = {readRows:async({sheet}:any)=>data[sheet]||[],appendRows:async()=>{throw Error("No writes")},upsertRows:async()=>{throw Error("No writes")}}
    const batch = async({sheets}:any)=>Object.fromEntries(sheets.map((s:string)=>[s,data[s]||[]]))
    const wide = Array.from({length:size},(_,i)=>({id:`${i}`,nom:`Club ${i}`,statut:"ACTIF",email:`fixture${i}@example.invalid`}))
    const grid = [Object.keys(wide[0]),...wide.map(Object.values)]
    const numbered = wide.map((row,i)=>({id:row.id,nomComplet:row.nom,licenceNumero:String((i*7919)%size).padStart(6,"0")}))
    const makeCases = ({licences,clubs,territory,dashboard,tables,sheets,season}:Record<string,any>): Record<string,()=>any> => ({
      "licences-list":()=>licences.listAthleteLicences({}, {role:"federal"}, deps),
      "licences-club-summary":()=>licences.athleteLicenceClubSummary({role:"federal"},deps),
      "club-profile":()=>territory.buildTerritorialProfile("clubs","C0",data,{}),
      "entente-profile":()=>territory.buildTerritorialProfile("ententes","E",data,{}),
      "ligue-profile":()=>territory.buildTerritorialProfile("ligues","G",data,{}),
      "club-members":()=>clubs.loadClubActors("C0",data.EQUIPES.filter(t=>t.id_club==="C0").map(t=>({id:t.id_equipe})),{batch,season:async()=>({currentSeasonId:"S3"})}),
      "dashboard-summary":()=>dashboard.loadDashboardSummary({batch}),
      "table-search":()=>tables.filterTableRows(wide,"club 12",{statut:"ACTIF"}),
      "licence-number-sort":()=>[...numbered].sort(season.compareLicenceNumbers),
      "sheet-conversion":()=>sheets.sheetValuesToRows(grid),
    })
    const cases = makeCases(modules), oldCases = original ? makeCases(original) : null
    for (const [name, fn] of Object.entries(cases)) {
      const value = await fn()
      if(name==="dashboard-summary") delete value.refreshedAt
      const json=JSON.stringify(value), hash=createHash("sha256").update(json).digest("hex")
      if(oldCases) {
        const old = await oldCases[name]()
        if(name==="dashboard-summary")delete old.refreshedAt
        assert.equal(JSON.stringify(old),json,`Different output: ${name}/${size}`)
        const functions={before:oldCases[name],after:fn},samples={before:[] as number[],after:[] as number[]},walls={before:[] as number[],after:[] as number[]},batches={before:1,after:1}
        for(const key of ["before","after"] as const) {
          for(let i=0;i<3;i++)await functions[key]()
          const start=performance.now();await functions[key]();const ms=performance.now()-start
          batches[key]=Math.max(1,Math.min(100,Math.ceil(40/Math.max(ms,0.1))))
        }
        for(let pair=0;pair<7;pair++)for(const key of (pair%2?["after","before"]:["before","after"]) as ("before"|"after")[]) {
          const c=process.cpuUsage(),s=performance.now()
          for(let i=0;i<batches[key];i++)await functions[key]()
          const usage=process.cpuUsage(c)
          samples[key].push((usage.user+usage.system)/1000/batches[key]);walls[key].push((performance.now()-s)/batches[key])
        }
        const result={name,size,equal:true,hash,bytes:Buffer.byteLength(json),batches,cpuMs:{before:median(samples.before),after:median(samples.after)},wallMs:{before:median(walls.before),after:median(walls.after)},samples,walls}
        results.push(result);console.log(JSON.stringify({name,size,cpuMs:result.cpuMs,wallMs:result.wallMs}))
        continue
      }
      for(let i=0;i<2;i++)await fn()
      const start=performance.now();await fn();const estimate=performance.now()-start
      const batchSize=Math.max(1,Math.min(50,Math.ceil(30/Math.max(estimate,0.1))))
      const cpu:number[]=[],wall:number[]=[]
      for(let sample=0;sample<7;sample++) {
        const c=process.cpuUsage(),s=performance.now()
        for(let i=0;i<batchSize;i++)await fn()
        const usage=process.cpuUsage(c)
        cpu.push((usage.user+usage.system)/1000/batchSize);wall.push((performance.now()-s)/batchSize)
      }
      const result={name,size,batchSize,cpuMs:median(cpu),wallMs:median(wall),bytes:Buffer.byteLength(json),hash,cpu,wall}
      results.push(result)
      console.log(JSON.stringify({name,size,cpuMs:result.cpuMs,wallMs:result.wallMs}))
    }
  }
  await mkdir(output,{recursive:true})
  if(phase!=="before" && phase!=="paired") {
    const before=JSON.parse(await readFile(`${output}/before.json`,"utf8"))
    for(const result of results) {
      const old=before.results.find((r:any)=>r.name===result.name&&r.size===result.size)
      assert.equal(result.hash,old.hash,`Result changed: ${result.name}/${result.size}`)
    }
  }
  await writeFile(`${output}/${phase}.json`,JSON.stringify({phase,node:process.version,scope:"Synthetic services only; excludes auth, Google I/O and browser. Seven samples after warmup. Windows CPU quantization applies.",results},null,2))
}
main().catch(error=>{console.error(error);process.exitCode=1})
