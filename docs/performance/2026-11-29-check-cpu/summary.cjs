const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks');
const {factory}=require('../2026-11-27-cpu-fluidite/scripts/loader.cjs'),{fixture}=require('../2026-11-27-cpu-fluidite/scripts/fixtures.cjs');
const out=__dirname,source=fs.readFileSync('lib/licences.ts','utf8'),file=path.join(out,'licences-before.ts.txt');if(!fs.existsSync(file))fs.writeFileSync(file,source);
const old='valid: activeAffiliation(affiliation, today) && clean(affiliation.id_athlete) === athleteId && clean(licence.id_statut_licence) === "STL001"',replacement='valid: clean(licence.id_statut_licence) === "STL001" && clean(affiliation.id_athlete) === athleteId && activeAffiliation(affiliation, today)';
function service(data,side,fail){let reads=0;const blocked=()=>{throw Error('I/O forbidden')},readRows=async p=>{reads++;if(p.sheet===fail)throw Error('Synthetic source failure');return data[p.sheet]||[]};const text=side==='before'?fs.readFileSync(file,'utf8'):side==='prototype'?fs.readFileSync(file,'utf8').replace(old,replacement):source;
 const loader=factory({stubs:{'lib/google-sheets':{readSheetRows:readRows,appendSheetRowsAtomically:blocked,upsertSheetRowsAtomically:blocked},'lib/google-clients':{getSheetsReadClient:blocked,getSheetsWriteClient:blocked}},transforms:{'lib/licences':()=>text}});
 return {run:scope=>loader.load('@/lib/licences').athleteLicenceClubSummary(scope,{readRows,appendRows:blocked,upsertRows:blocked}),reset:()=>{reads=0},reads:()=>reads};}
const median=a=>[...a].sort((a,b)=>a-b)[Math.floor(a.length/2)];
async function main(){const side=process.argv.includes('--implemented')?'implemented':'prototype',samples=[],comparisons=[];
for(const variant of ['empty','duplicates','orphans','unknown-sex','missing-season','invalid-dates','wrong-owner','inactive','missing-team','unknown-status']){
 const data=fixture(12);
 if(variant==='empty')data.ATHLETE_LICENCES=[];
 if(variant==='duplicates')data.ATHLETE_LICENCES.push(...data.ATHLETE_LICENCES.slice(0,6).map(r=>({...r,id_licence:'DUP-'+r.id_licence})));
 if(variant==='orphans')data.ATHLETE_LICENCES[0].id_affiliation_athlete='MISSING';
 if(variant==='unknown-sex')data.ATHLETES[0].id_sexe='SEX099';
 if(variant==='missing-season')data.ATHLETE_LICENCES[0].id_saison='UNKNOWN';
 if(variant==='invalid-dates')data.ATHLETE_AFFILIATIONS[2].date_debut='invalid';
 if(variant==='wrong-owner')data.ATHLETE_AFFILIATIONS[2].id_athlete='OTHER';
 if(variant==='inactive')data.ATHLETE_LICENCES.forEach(r=>r.id_statut_licence='STL002');
 if(variant==='missing-team')data.EQUIPES=[];
 if(variant==='unknown-status')data.ATHLETE_LICENCES[0].id_statut_licence='UNKNOWN';
 const before=service(data,'before'),after=service(data,side);
 for(const scope of [{role:'federal'},{role:'ligue',ligueId:'L1'},{role:'entente',ententeId:'E1'},{role:'entente',ententeId:'OUTSIDE'}]){assert.deepEqual(await after.run(scope),await before.run(scope));comparisons.push({variant,scope,equivalent:true});}
}
for(const fail of ['ATHLETE_LICENCES','ATHLETE_AFFILIATIONS','ATHLETES','EQUIPES','CLUBS','ENTENTES','LIGUES','SAISON','STATUT_LICENCE','SEXES']){for(const variant of ['before',side])await assert.rejects(service(fixture(2),variant,fail).run({role:'federal'}),/Synthetic source failure/);comparisons.push({sourceFailure:fail,equivalent:true});}
for(const mode of ['separate-affiliations','same-active-affiliation']){
 const data=fixture(8192);if(mode==='same-active-affiliation')for(const row of data.ATHLETE_LICENCES)row.id_affiliation_athlete=row.id_affiliation_athlete.replace(/-[123]$/,'-3');
 const before=service(data,'before'),after=service(data,side);
 for(const scope of [{role:'federal'},{role:'ligue',ligueId:'L1'},{role:'entente',ententeId:'E1'}]){const expected=await before.run(scope);assert.deepEqual(await after.run(scope),expected);comparisons.push({mode,scope,equivalent:true});}
 const scope={role:'federal'},expected=await before.run(scope);for(let i=0;i<2;i++){await before.run(scope);await after.run(scope)}
 const iterations=4;
 for(let round=0;round<9;round++)for(const variant of round%2?[side,'before']:['before',side]){const s=variant==='before'?before:after;s.reset();const cpu=process.cpuUsage(),start=performance.now();let value;for(let i=0;i<iterations;i++)value=await s.run(scope);const batchElapsedMs=performance.now()-start,used=process.cpuUsage(cpu),batchCpuMs=(used.user+used.system)/1000;assert.deepEqual(value,expected);assert.equal(s.reads(),10*iterations);samples.push({mode,variant,round,iterations,records:data.ATHLETE_LICENCES.length,batchCpuMs,batchElapsedMs,cpuMs:batchCpuMs/iterations,elapsedMs:batchElapsedMs/iterations,logicalReads:s.reads()/iterations,externalCalls:0,jsonBytes:Buffer.byteLength(JSON.stringify(value))});}
}
const results=['separate-affiliations','same-active-affiliation'].flatMap(mode=>['before',side].map(variant=>{const rows=samples.filter(s=>s.mode===mode&&s.variant===variant);return {mode,variant,cpuMedian:median(rows.map(s=>s.cpuMs)),elapsedMedian:median(rows.map(s=>s.elapsedMs)),jsonBytes:rows[0].jsonBytes}}));
const q=(a,f)=>[...a].sort((a,b)=>a-b)[Math.floor((a.length-1)*f)];for(const r of results){const a=samples.filter(s=>s.mode===r.mode&&s.variant===r.variant);r.cpuQ1=q(a.map(s=>s.cpuMs),.25);r.cpuQ3=q(a.map(s=>s.cpuMs),.75);r.elapsedQ1=q(a.map(s=>s.elapsedMs),.25);r.elapsedQ3=q(a.map(s=>s.elapsedMs),.75);}
fs.writeFileSync(path.join(out,'summary-'+side+'-results.json'),JSON.stringify({utc:new Date().toISOString(),metadata:{node:process.version,icu:process.versions.icu,os:require('node:os').release(),cpuQuantisation:'Windows; batches of 4, per-call values reported',rounds:9,warmups:2,businessDay:'2026-11-26 fixed by shared source loader',generation:'outside timing',network:'closed in-memory adapters',concurrency:'one diagnostic, other user processes uncontrolled'},comparisons,samples,results},null,2));console.log(JSON.stringify({comparisons:comparisons.length,results},null,2));}
main().catch(e=>{console.error(e);process.exitCode=1});
