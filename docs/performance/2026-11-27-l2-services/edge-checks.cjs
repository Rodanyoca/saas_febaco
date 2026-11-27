const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {services}=require('./services.cjs'),{fixture}=require('../2026-11-27-cpu-fluidite/scripts/fixtures.cjs');
async function outcome(fn){try{return{ok:true,value:await fn()}}catch(e){return{ok:false,error:{code:e.code,status:e.status,fields:e.fields,message:e.message}}}}
async function main(){let comparisons=0;const results=[];
for(const variant of ['normal','malformed','duplicates','zero-ids','number-conflict']){
 const data=fixture(8);
 if(variant==='malformed'){data.ATHLETE_AFFILIATIONS[2].date_debut='2026-99-99';data.ATHLETE_AFFILIATIONS[5].date_fin='1900-01-01';data.EQUIPES.shift()}
 if(variant==='duplicates'){data.ATHLETE_AFFILIATIONS.push({...data.ATHLETE_AFFILIATIONS[2],id_affiliation_athlete:'OTHER-TEAM',id_equipe:'T2'});data.ATHLETE_LICENCES.push({...data.ATHLETE_LICENCES[2],id_licence:'TIE'});data.ATHLETES.push({...data.ATHLETES[0],nom_complet:'Dernier doublon'})}
 if(variant==='zero-ids')for(const row of [...data.ATHLETES,...data.ATHLETE_AFFILIATIONS,...data.ATHLETE_LICENCES]){if(row.id_athlete==='SYN-000000')row.id_athlete='0001';else if(row.id_athlete==='SYN-000001')row.id_athlete='1'}
 if(variant==='number-conflict')data.ATHLETE_LICENCES[3].numero_licence=data.ATHLETE_LICENCES[0].numero_licence;
 for(const kind of ['coach','medecin','officiel']){
  const prefix={coach:'COACH',medecin:'MEDECINS',officiel:'OFFICIELS'}[kind],sheet={coach:'COACHS',medecin:'MEDECINS',officiel:'OFFICIELS'}[kind];
  data[sheet]=data.ATHLETES.map(row=>({...row,['id_'+kind]:row.id_athlete}));
  data[prefix+'_AFFILIATIONS']=data.ATHLETE_AFFILIATIONS.map(row=>({...row,['id_'+kind]:row.id_athlete,['id_affiliation_'+kind]:row.id_affiliation_athlete,id_fonction:'FON005',id_type_entite:'STR003',id_entite:'0001'}));
 }
 data.FONCTIONS=[{id_fonction:'FON005',nom_fonction:'Fonction synthétique'}];
 const before=services(data,true),after=services(data),target=variant==='zero-ids'?'0001':'SYN-000000';
 const compare=async fn=>{before.reset();after.reset();assert.deepEqual(await outcome(()=>fn(after)),await outcome(()=>fn(before)),variant);assert.deepEqual(after.reads,before.reads,'Contrat de lecture inchangé');comparisons++};
 for(const scope of [{role:'federal'},{role:'ligue',ligueId:'L1'},{role:'entente',ententeId:'E1'}]){
  for(const filters of [{},{athleteId:target},{athleteId:'UNKNOWN'},{athleteId:target,seasonId:'S3',teamId:'T1',statusId:'STL001',search:'00'},{athleteId:' '+target+' '},{search:'alpha'},{statusId:'UNKNOWN'}])await compare(s=>s.licences.listAthleteLicences(filters,scope,s.deps));
  for(const query of [{mode:'ATHLETE',athleteId:target,seasonId:'S3'},{mode:'ATHLETE',athleteId:target,seasonId:'UNKNOWN'},{mode:'EQUIPE',teamId:'T1',seasonId:'S3'},{mode:'EQUIPE',teamId:'UNKNOWN',seasonId:'S3'}])await compare(s=>s.licences.getAthleteLicenceEligibility(query,scope,s.deps));
 }
 for(const kind of ['athlete','coach','medecin','officiel'])for(const filters of [{},{actorId:target},target,{actorId:'UNKNOWN'},{actorId:target,equipeId:'T1'},{actorId:target,clubId:'0001',ligueId:'L1'},{actorId:' '+target+' '}])await compare(s=>s.affiliations.listAffiliations(kind,filters,s.deps));
 results.push({variant,passed:true});
}
// Actual source clock, immediately before and after midnight in Kinshasa.
const data=fixture(2);for(const row of data.ATHLETE_AFFILIATIONS.filter(r=>r.id_statut_affiliation==='SAF001'))row.date_fin='2026-11-26';
const s=services(data);s.loader.clock.value=Date.UTC(2026,10,26,22,59,59,999);
assert.equal((await s.licences.listAthleteLicences({athleteId:'SYN-000000'},{role:'federal'},s.deps)).licences.find(r=>r.seasonId==='S3').valid,true);
s.loader.clock.value++;assert.equal((await s.licences.listAthleteLicences({athleteId:'SYN-000000'},{role:'federal'},s.deps)).licences.find(r=>r.seasonId==='S3').valid,false);
// Cross midnight while rendering: the entire response uses the captured day.
s.loader.clock.value=Date.UTC(2026,10,26,22,59,59,999);const Original=Intl.DateTimeFormat;let formats=0;
Intl.DateTimeFormat=new Proxy(Original,{construct(target,args){const fmt=new target(...args);return{formatToParts(date){const parts=fmt.formatToParts(date);formats++;s.loader.clock.value++;return parts}}}});
try{const full=await s.licences.listAthleteLicences({seasonId:'S3'},{role:'federal'},s.deps);assert.equal(formats,1);assert.ok(full.licences.every(r=>r.valid))}finally{Intl.DateTimeFormat=Original}
fs.writeFileSync(path.join(__dirname,'mesures/edge-checks.json'),JSON.stringify({utc:new Date().toISOString(),comparisons,results,midnight:'before, after and within-response coherent day passed',realExternalCalls:0},null,2));console.log(JSON.stringify({comparisons,variants:results.length,midnight:true}));
}
main().catch(e=>{console.error(e);process.exitCode=1});
