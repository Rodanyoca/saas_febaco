const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');const {services}=require('./services.cjs'),{fixture}=require('../2026-11-27-cpu-fluidite/scripts/fixtures.cjs');
const fields=['id','__key','nomComplet','nom_complet','prenom','nom','avatarUrl','sexe','dateNaissance','idNational','idFiba','statut','licenceNumero','licenceDisplay','licenceState','licenceAmbiguous'];
const pick=row=>Object.fromEntries(fields.filter(key=>Object.hasOwn(row,key)).map(key=>[key,row[key]]));
async function main(){let comparisons=0;const cases=[];for(const variant of ['normal','empty','ambiguous','no-season','duplicates']){
 const data=fixture(24);if(variant==='empty')data.ATHLETES=[];if(variant==='ambiguous')data.ATHLETE_LICENCES.push({...data.ATHLETE_LICENCES[2],id_licence:'DUP'});if(variant==='no-season')data.PARAMETRES_SYSTEME=[];if(variant==='duplicates')data.ATHLETES.push({...data.ATHLETES[0],nom_complet:'Alpha doublon'});
 const before=services(data,true),after=services(data);for(const scope of [null,{idLigue:'L1'},{idEntente:'E1'}]){before.setScope(scope);after.setScope(scope);
 for(const query of ['', '?search=alpha','?sort=licence&direction=desc','?sort=licence&direction=asc','?id=SYN-000000','?id=UNKNOWN','?id=%20','?view=other']){
  const invoke=async(s,q)=>{const r=await s.api.GET(new Request('http://fixture/api/athletes'+q));return{status:r.status,body:await r.json()}};
  before.reset();after.reset();const old=await invoke(before,query),full=await invoke(after,query);assert.deepEqual(full,old,'Full/default contract '+variant+query);assert.deepEqual(after.reads,before.reads);comparisons++;
  after.reset();const projected=await invoke(after,query+(query?'&':'?')+'view=table');const id=new URL('http://fixture/'+query).searchParams.get('id')?.trim();const view=new URL('http://fixture/'+query).searchParams.get('view');const shouldProject=!id&&(!view||view==='table');
  const expected=shouldProject&&full.status===200?{...full,body:{...full.body,athletes:full.body.athletes.map(pick)}}:full;
  assert.deepEqual(projected,expected,'Explicit table contract '+variant+query);assert.deepEqual(after.reads,before.reads);comparisons++;
 }
 }cases.push({variant,passed:true});
}
const data=fixture(4),s=services(data);const deps=s.loader.load('@/lib/athlete-table');assert.deepEqual([...deps.athleteTableFields],fields);
const full=await(await s.api.GET(new Request('http://fixture/api/athletes'))).json(),table=await(await s.api.GET(new Request('http://fixture/api/athletes?view=table'))).json();assert.ok(Buffer.byteLength(JSON.stringify(table))<Buffer.byteLength(JSON.stringify(full)));
fs.writeFileSync(path.join(__dirname,'mesures/contract-'+(process.argv.includes('--baseline')?'baseline':'final')+'.json'),JSON.stringify({utc:new Date().toISOString(),comparisons,cases,realExternalCalls:0},null,2));console.log(JSON.stringify({comparisons,cases:cases.length}));}
main().catch(e=>{fs.writeFileSync(path.join(__dirname,'mesures/contract-failure.json'),JSON.stringify({recordedUtc:new Date().toISOString(),message:e.message.slice(0,300),baseline:process.argv.includes('--baseline')},null,2));console.error(e.message.slice(0,500));process.exitCode=1});
