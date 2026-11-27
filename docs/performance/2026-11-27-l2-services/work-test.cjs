// Red/green work signal through actual services. No real network or writes.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {services}=require('./services.cjs'),{fixture}=require('../2026-11-27-cpu-fluidite/scripts/fixtures.cjs');
async function main(){const results=[];for(const before of [true,false])for(const scenario of ['licence-history','affiliation-history','eligibility']){
 const data=fixture(128);let names=0,formatters=0;
 for(const row of data.ATHLETES){const name=row.nom_complet;Object.defineProperty(row,'nom_complet',{enumerable:true,get(){names++;return name}})}
 const s=services(data,before),original=Intl.DateTimeFormat;
 Intl.DateTimeFormat=new Proxy(original,{construct(target,args,newTarget){formatters++;return Reflect.construct(target,args,newTarget)}});
 let value;try{value=scenario==='licence-history'?await s.licences.listAthleteLicences({athleteId:'SYN-000000'},{role:'federal'},s.deps):scenario==='affiliation-history'?await s.affiliations.listAffiliations('athlete',{actorId:'SYN-000000'},s.deps):await s.licences.getAthleteLicenceEligibility({mode:'ATHLETE',athleteId:'SYN-000000',seasonId:'S3'},{role:'federal'},s.deps)}finally{Intl.DateTimeFormat=original}
 results.push({scenario,variant:before?'before':'after',names,formatters,logicalReads:s.reads.length,jsonBytes:Buffer.byteLength(JSON.stringify(value))});
 }
 fs.mkdirSync(path.join(__dirname,'mesures'),{recursive:true});fs.writeFileSync(path.join(__dirname,'mesures/work-'+(process.argv.includes('--baseline')?'baseline':'final')+'.json'),JSON.stringify({utc:new Date().toISOString(),realExternalCalls:0,results},null,2));console.log(JSON.stringify(results));
 for(const result of results.filter(r=>r.variant==='after')){assert.ok(result.names<=6,'Enrichissement hors acteur');assert.ok(result.formatters<=1,'Jour recalculé par ligne')}
}
main().catch(e=>{console.error(e);process.exitCode=1});
