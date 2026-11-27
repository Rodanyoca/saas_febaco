const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks');
const {fixture}=require('../2026-11-27-cpu-fluidite/scripts/fixtures.cjs'),{services}=require('./services.cjs');
const out=path.resolve(__dirname,'mesures');
const quantile=(a,q)=>{const s=[...a].sort((x,y)=>x-y);return s[Math.floor((s.length-1)*q)]};
const distribution=a=>({median:quantile(a,.5),p25:quantile(a,.25),p75:quantile(a,.75),min:Math.min(...a),max:Math.max(...a)});
async function plain(value){return value instanceof Response?value.json():value}
async function main(){const results=[],comparisons=[];const metadata={utc:new Date().toISOString(),node:process.version,icu:process.versions.icu,os:{platform:os.platform(),release:os.release(),arch:os.arch(),cpus:os.cpus().length,totalMemory:os.totalmem(),freeMemory:os.freemem(),loadavg:os.loadavg()},concurrency:'single diagnostic process; no build/browser/benchmark launched concurrently by this study; other applications uncontrolled',businessDay:'2026-11-26 Africa/Kinshasa (fixed source Date)',network:'closed injected adapters; zero real external calls',warmups:2,rounds:9,variants:'before = captured before-lot sources; after = actual implemented sources; no prototype code substituted'};
 for(const n of [128,1024]){
  const data=fixture(n),current=services(data,true),prototype=services(data),federal={role:'federal'},target='SYN-000000';
  const scenarios=[
   {name:'athletes-list-federal-api',run:s=>s.api.GET(new Request('http://fixture/api/athletes'))},
   {name:'athletes-list-territorial-api',territorial:true,run:s=>s.api.GET(new Request('http://fixture/api/athletes'))},
   {name:'athlete-detail-known-api',run:s=>s.api.GET(new Request('http://fixture/api/athletes?id='+target))},
   {name:'athlete-detail-unknown-api',run:s=>s.api.GET(new Request('http://fixture/api/athletes?id=UNKNOWN'))},
   {name:'licence-history-known',pair:true,run:s=>s.licences.listAthleteLicences({athleteId:target},federal,s.deps)},
   {name:'licence-history-unknown',pair:true,run:s=>s.licences.listAthleteLicences({athleteId:'UNKNOWN'},federal,s.deps)},
   {name:'affiliation-history-known',pair:true,run:s=>s.affiliations.listAffiliations('athlete',{actorId:target},s.deps)},
   {name:'licence-eligibility-actor',pair:true,run:s=>s.licences.getAthleteLicenceEligibility({mode:'ATHLETE',seasonId:'S3',athleteId:target},federal,s.deps)},
   {name:'licences-club-summary',run:s=>s.licences.athleteLicenceClubSummary(federal,s.deps)},
  ];
  for(const scenario of scenarios.filter(s=>s.pair)){for(const s of [current,prototype])s.setScope(scenario.territorial?{idLigue:'L1'}:null);const sides=scenario.pair?['before','after']:['before'],instances={before:current,after:prototype},repetitions=n===128?3:1,expected=JSON.stringify(await plain(await scenario.run(current)));
   for(const side of sides)assert.equal(JSON.stringify(await plain(await scenario.run(instances[side]))),expected);
   for(let warm=0;warm<2;warm++)for(const side of sides)await scenario.run(instances[side]);
   const samples=Object.fromEntries(sides.map(s=>[s,[]]));
   for(let round=0;round<9;round++)for(const side of round%2?[...sides].reverse():sides){const s=instances[side];s.reset();const startCpu=process.cpuUsage(),start=performance.now();let value;for(let i=0;i<repetitions;i++)value=await scenario.run(s);const elapsedMs=performance.now()-start,used=process.cpuUsage(startCpu);const normalized=await plain(value);assert.equal(JSON.stringify(normalized),expected);samples[side].push({round,order:(round%2?[...sides].reverse():sides).indexOf(side),cpuMs:(used.user+used.system)/1000,elapsedMs,repetitions,jsonBytes:Buffer.byteLength(JSON.stringify(normalized)),logicalReads:s.reads.length,logicalRanges:s.reads.reduce((sum,r)=>sum+(r.sheets?.length||1),0),realExternalCalls:0});}
   for(const side of sides){const raw=samples[side],result={scenario:scenario.name,variant:side,athletes:n,affiliations:data.ATHLETE_AFFILIATIONS.length,licences:data.ATHLETE_LICENCES.length,repetitionsPerSample:repetitions,samples:raw,cpuMsPerCall:distribution(raw.map(r=>r.cpuMs/repetitions)),elapsedMsPerCall:distribution(raw.map(r=>r.elapsedMs/repetitions)),jsonBytes:raw[0].jsonBytes,logicalReadsPerCall:raw[0].logicalReads/repetitions,logicalRangesPerCall:raw[0].logicalRanges/repetitions};results.push(result);console.log(JSON.stringify({scenario:result.scenario,variant:side,n,cpuMedian:result.cpuMsPerCall.median,elapsedMedian:result.elapsedMsPerCall.median,reads:result.logicalReadsPerCall,bytes:result.jsonBytes}));}
   if(scenario.pair)comparisons.push({scenario:scenario.name,n,equivalent:true,alternatingPairs:9});
   fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'benchmark.json'),JSON.stringify({metadata,results,comparisons},null,2));
  }
 }
 const lines=['| Scénario | Athlètes / licences | Variante | CPU médian ms/appel [Q1–Q3] | Durée médiane ms/appel [Q1–Q3] | Lectures logiques / plages | JSON octets |','|---|---:|---|---:|---:|---:|---:|'];
 for(const r of results){const fmt=d=>`${d.median.toFixed(3)} [${d.p25.toFixed(3)}–${d.p75.toFixed(3)}]`;lines.push(`| ${r.scenario} | ${r.athletes} / ${r.licences} | ${r.variant} | ${fmt(r.cpuMsPerCall)} | ${fmt(r.elapsedMsPerCall)} | ${r.logicalReadsPerCall} / ${r.logicalRangesPerCall} | ${r.jsonBytes} |`)}fs.writeFileSync(path.join(out,'benchmark-table.md'),lines.join('\n')+'\n');
}
main().catch(e=>{console.error(e);process.exitCode=1});
