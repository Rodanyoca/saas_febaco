const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{services}=require('./services.cjs'),{fixture}=require('../2026-11-27-cpu-fluidite/scripts/fixtures.cjs');
async function main(){const results=[];for(const before of [true,false]){
 const data=fixture(1024);let unusedLicenceFields=0,teamNames=0;
 for(const row of data.ATHLETE_LICENCES)for(const key of ['observations','numero_licence']){const value=row[key];Object.defineProperty(row,key,{enumerable:true,get(){unusedLicenceFields++;return value}})}
 for(const row of data.EQUIPES){const value=row.nom_equipe;Object.defineProperty(row,'nom_equipe',{enumerable:true,get(){teamNames++;return value}})}
 const s=services(data,before),value=await s.licences.athleteLicenceClubSummary({role:'federal'},s.deps);results.push({variant:before?'before':'after',unusedLicenceFields,teamNames,logicalReads:s.reads.length,jsonBytes:Buffer.byteLength(JSON.stringify(value))});
}
fs.writeFileSync(path.join(__dirname,'mesures/work.json'),JSON.stringify({utc:new Date().toISOString(),notTimed:true,realExternalCalls:0,results},null,2));assert.equal(results[1].unusedLicenceFields,0);assert.equal(results[1].teamNames,0);assert.equal(results[1].jsonBytes,results[0].jsonBytes);console.log(JSON.stringify(results));}
main().catch(e=>{console.error(e);process.exitCode=1});
