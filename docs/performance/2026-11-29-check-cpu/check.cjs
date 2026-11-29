// Closed diagnostic: actual TS services, synthetic memory only, no network or writes.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks');
const {factory}=require('../2026-11-27-cpu-fluidite/scripts/loader.cjs'),{fixture}=require('../2026-11-27-cpu-fluidite/scripts/fixtures.cjs');
const out=__dirname,source=fs.readFileSync('lib/dashboard/affiliation-summary.ts','utf8');
if(!fs.existsSync(path.join(out,'dashboard-before.ts.txt')))fs.writeFileSync(path.join(out,'dashboard-before.ts.txt'),source);
const prototype=`export function summarizeDashboardLicences(athleteRows: DataRow[], actorRows: DataRow[], statusRows: DataRow[], today = new Date().toISOString().slice(0, 10)) {
 const statuses = new Map(statusRows.map(row => [String(row.id_statut_licence ?? "").trim(), normalize(row.nom_statut_licence)]));
 const families = ["Athlètes", "Entraîneurs", "Arbitres", "Médecins", "Officiels"].map(label => ({label,total:0,active:0,expired:0}));
 const byType = new Map([["TAC002",families[1]],["TAC004",families[2]],["TAC005",families[3]],["TAC003",families[4]]]);
 let total=0,active=0,expired=0;
 const count=(rows:DataRow[],athletes:boolean)=>{for(const row of rows){
  const status=statuses.get(String(row.id_statut_licence ?? "").trim());
  const isExpired=status?.includes("EXPIRE") || Boolean(String(row.date_fin_validite ?? "").trim() && String(row.date_fin_validite) < today);
  const isActive=status === "ACTIVE" && !isExpired;
  total++;if(isActive)active++;if(isExpired)expired++;
  const family=athletes?families[0]:byType.get(row.id_type_acteur as string);
  if(family){family.total++;if(isActive)family.active++;if(isExpired)family.expired++;}
 }};
 count(athleteRows,true);count(actorRows,false);
 return {total,active,expired,families};
}`;
function dashboard(variant){const s=variant==='before'?fs.readFileSync(path.join(out,'dashboard-before.ts.txt'),'utf8'):variant==='prototype'?source.slice(0,source.indexOf('export function summarizeDashboardLicences'))+prototype:fs.readFileSync('lib/dashboard/affiliation-summary.ts','utf8');return factory({transforms:{'lib/dashboard/affiliation-summary':()=>s}}).load('@/lib/dashboard/affiliation-summary').summarizeDashboardLicences;}
const quantile=(a,q)=>[...a].sort((a,b)=>a-b)[Math.floor((a.length-1)*q)],stats=a=>({median:quantile(a,.5),q1:quantile(a,.25),q3:quantile(a,.75),min:Math.min(...a),max:Math.max(...a)});
async function main(){const side=process.argv.includes('--implemented')?'implemented':'prototype',before=dashboard('before'),after=dashboard(side),samples=[],checks=[];
 const statuses=[{id_statut_licence:'A',nom_statut_licence:'ACTIVE'},{id_statut_licence:'E',nom_statut_licence:'EXPIRÉE'},{id_statut_licence:'S',nom_statut_licence:'SUSPENDUE'}];
 for(let seed=0;seed<40;seed++){
  const rows=Array.from({length:seed*3},(_,i)=>({id_statut_licence:['A','E','S','?',''][i%5],date_fin_validite:['','2026-11-28','2026-11-29','2027-01-01','invalid','  '][(i+seed)%6],id_type_acteur:['TAC002','TAC003','TAC004','TAC005','OTHER',undefined][(i+seed)%6]}));
  for(const refs of [statuses,[],[...statuses,{id_statut_licence:'A',nom_statut_licence:'AUTRE'}]])for(const today of ['2026-11-29','2020-01-01']){const args=[rows.slice(0,seed),rows.slice(seed),refs,today];assert.deepEqual(after(...args),before(...args));checks.push({seed,passed:true});}
 }
 for(const n of [1024,8192]){
  const data=fixture(n),athletes=data.ATHLETE_LICENCES.map((row,i)=>({...row,id_statut_licence:['A','E','S'][i%3],date_fin_validite:i%5?'':'2026-01-01'})),actors=Array.from({length:n},(_,i)=>({id_statut_licence:['A','E','?'][i%3],id_type_acteur:['TAC002','TAC003','TAC004','TAC005','OTHER'][i%5],date_fin_validite:i%5?'':'2026-01-01'}));
  const run=fn=>fn(athletes,actors,statuses,'2026-11-29'),expected=run(before);assert.deepEqual(run(after),expected);
  for(let i=0;i<2;i++){run(before);run(after)}
  // Windows process CPU is quantised: measure batches, report per-call CPU separately.
  const iterations=n===1024?200:100;
  for(let round=0;round<9;round++)for(const variant of round%2?[side,'before']:['before',side]){const fn=variant==='before'?before:after,cpu=process.cpuUsage(),start=performance.now();let value;for(let iteration=0;iteration<iterations;iteration++)value=run(fn);const batchElapsedMs=performance.now()-start,used=process.cpuUsage(cpu),batchCpuMs=(used.user+used.system)/1000;assert.deepEqual(value,expected);samples.push({n,records:athletes.length+actors.length,round,variant,iterations,batchCpuMs,batchElapsedMs,cpuMs:batchCpuMs/iterations,elapsedMs:batchElapsedMs/iterations,jsonBytes:Buffer.byteLength(JSON.stringify(value)),logicalReads:0,externalCalls:0});}
 }
 const accesses={};for(const [variant,fn] of [['before',before],[side,after]]){let statusReads=0;const row={id_type_acteur:'TAC002',date_fin_validite:'',get id_statut_licence(){statusReads++;return 'A'}};fn([row],[row],statuses,'2026-11-29');accesses[variant]={records:2,statusReads};}
 const results=[1024,8192].flatMap(n=>['before',side].map(variant=>{const rows=samples.filter(s=>s.n===n&&s.variant===variant);return {n,records:rows[0].records,variant,cpuMs:stats(rows.map(r=>r.cpuMs)),elapsedMs:stats(rows.map(r=>r.elapsedMs)),jsonBytes:rows[0].jsonBytes}}));
 const result={utc:new Date().toISOString(),base:'8fce1a307f67b909e14296961a2128299b8f05eb',metadata:{node:process.version,icu:process.versions.icu,os:os.release(),arch:os.arch(),memory:os.totalmem(),freeMemory:os.freemem(),cpus:os.cpus().length,loadavg:os.loadavg(),concurrency:'one diagnostic, no build/browser; other user processes uncontrolled',warmups:2,rounds:9,fixtureGeneration:'outside measured regions',externalCalls:0},comparisons:checks.length,accesses,results,samples};
 fs.writeFileSync(path.join(out,side+'-results.json'),JSON.stringify(result,null,2));console.log(JSON.stringify({comparisons:checks.length,accesses,results},null,2));
 if(process.argv.includes('--assert-work'))assert.ok(accesses[side].statusReads<=2,'One status lookup per record required');
}
main().catch(e=>{console.error(e);process.exitCode=1});
