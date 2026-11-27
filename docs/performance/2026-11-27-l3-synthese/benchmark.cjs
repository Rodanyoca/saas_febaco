const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks');
const {fixture}=require('../2026-11-27-cpu-fluidite/scripts/fixtures.cjs'),{services}=require('./services.cjs');
const quantile=(a,q)=>{const s=[...a].sort((x,y)=>x-y);return s[Math.floor((s.length-1)*q)]},distribution=a=>({median:quantile(a,.5),p25:quantile(a,.25),p75:quantile(a,.75),min:Math.min(...a),max:Math.max(...a)});
async function main(){const results=[],comparisons=[];const metadata={utc:new Date().toISOString(),node:process.version,icu:process.versions.icu,os:{platform:os.platform(),release:os.release(),arch:os.arch(),cpus:os.cpus().length,totalMemory:os.totalmem(),freeMemory:os.freemem(),loadavg:os.loadavg()},concurrency:'one diagnostic process; no build or browser launched concurrently by this mission; other user applications uncontrolled',businessDay:'2026-11-26 fixed, Africa/Kinshasa',warmups:2,rounds:9,network:'closed in-memory adapters; no real external calls',before:'exact captured local source before L3, including L2',after:'actual implemented source, no prototype'};
for(const n of [128,1024]){
 const data=fixture(n),instances={before:services(data,true),after:services(data)};
 for(const scope of [{role:'federal'},{role:'ligue',ligueId:'L1'},{role:'entente',ententeId:'E1'}]){
  const user=scope.role==='federal'?null:scope.role==='ligue'?{idLigue:scope.ligueId}:{idEntente:scope.ententeId};for(const s of Object.values(instances))s.setScope(user);
  const run=s=>s.licences.athleteLicenceClubSummary(scope,s.deps),expected=JSON.stringify(await run(instances.before));assert.equal(JSON.stringify(await run(instances.after)),expected);
  for(let warm=0;warm<2;warm++)for(const s of Object.values(instances))await run(s);
  const samples={before:[],after:[]};
  for(let round=0;round<9;round++){
   const order=round%2?['after','before']:['before','after'];
   for(const side of order){const s=instances[side];s.reset();const startCpu=process.cpuUsage(),start=performance.now();const value=await run(s);const elapsedMs=performance.now()-start,cpu=process.cpuUsage(startCpu);assert.equal(JSON.stringify(value),expected);samples[side].push({round,order:order.indexOf(side),cpuMs:(cpu.user+cpu.system)/1000,elapsedMs,jsonBytes:Buffer.byteLength(JSON.stringify(value)),logicalReads:s.reads.length,logicalRanges:s.reads.reduce((n,r)=>n+(r.sheets?.length||1),0),realExternalCalls:0})}
  }
  for(const side of ['before','after']){const raw=samples[side],r={scenario:'club-summary-'+scope.role,variant:side,athletes:n,licences:data.ATHLETE_LICENCES.length,clubs:data.CLUBS.length,cpuMs:distribution(raw.map(r=>r.cpuMs)),elapsedMs:distribution(raw.map(r=>r.elapsedMs)),jsonBytes:raw[0].jsonBytes,logicalReads:raw[0].logicalReads,samples:raw};results.push(r);console.log(JSON.stringify({scenario:r.scenario,n,variant:side,cpuMedian:r.cpuMs.median,elapsedMedian:r.elapsedMs.median,reads:r.logicalReads,bytes:r.jsonBytes}))}
  comparisons.push({scenario:'club-summary-'+scope.role,athletes:n,equivalent:true,alternatingPairs:9});fs.writeFileSync(path.join(__dirname,'mesures/benchmark.json'),JSON.stringify({metadata,results,comparisons},null,2));
 }
}
const lines=['| Scénario | Athlètes / licences | Variante | CPU médian ms [Q1–Q3] | Durée médiane ms [Q1–Q3] | Lectures logiques | JSON octets |','|---|---:|---|---:|---:|---:|---:|'];const fmt=d=>`${d.median.toFixed(3)} [${d.p25.toFixed(3)}–${d.p75.toFixed(3)}]`;for(const r of results)lines.push(`| ${r.scenario} | ${r.athletes} / ${r.licences} | ${r.variant} | ${fmt(r.cpuMs)} | ${fmt(r.elapsedMs)} | ${r.logicalReads} | ${r.jsonBytes} |`);fs.writeFileSync(path.join(__dirname,'mesures/benchmark-table.md'),lines.join('\n')+'\n');
}
main().catch(e=>{console.error(e);process.exitCode=1});
