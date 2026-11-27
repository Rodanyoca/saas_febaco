const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {services}=require('./services.cjs'),{fixture}=require('../2026-11-27-cpu-fluidite/scripts/fixtures.cjs');
async function outcome(fn){try{return{ok:true,value:await fn()}}catch(e){return{ok:false,error:{code:e.code,status:e.status,fields:e.fields,message:e.message}}}}
async function main(){let comparisons=0;const cases=[];
const variants=['normal','empty','no-clubs','no-affiliations','no-teams','orphan','duplicates','duplicate-reference','seasons','invalid-dates','different-owner','zero-ids','keys-with-colons','inactive','unknown-sex','legacy-ligue'];
for(const variant of variants){const data=fixture(12);
 if(variant==='empty')data.ATHLETE_LICENCES=[];
 if(variant==='no-clubs')data.CLUBS=[];
 if(variant==='no-affiliations')data.ATHLETE_AFFILIATIONS=[];
 if(variant==='no-teams')data.EQUIPES=[];
 if(variant==='orphan'){data.ATHLETE_LICENCES[0].id_affiliation_athlete='MISSING';data.ATHLETES.shift();data.EQUIPES[1].id_club='MISSING'}
 if(variant==='duplicates')for(const row of data.ATHLETE_LICENCES.slice(0,6)){data.ATHLETE_LICENCES.push({...row,id_licence:'RECENT-'+row.id_licence,id_affiliation_athlete:'MISSING',date_delivrance:'2026-12-31'});data.ATHLETE_LICENCES.push({...row,id_licence:'TIE-'+row.id_licence})}
 if(variant==='duplicate-reference'){data.ATHLETES.push({...data.ATHLETES[0],nom_complet:'Dernier doublon',id_sexe:'SEX099'});data.EQUIPES.push({...data.EQUIPES[0],id_club:'0002'});data.CLUBS.push({...data.CLUBS[0],id_entente:'E2'});data.ATHLETE_AFFILIATIONS.push({...data.ATHLETE_AFFILIATIONS[2],id_athlete:'OTHER'})}
 if(variant==='seasons'){data.SAISON.push({id_saison:'S1',nom_saison:'Été 2'}, {id_saison:'S4',nom_saison:'Été 10'}, {id_saison:'S2',nom_saison:'Été 02'});data.ATHLETE_LICENCES[1].id_saison='UNKNOWN';data.ATHLETE_LICENCES[0].id_saison=''}
 if(variant==='invalid-dates'){data.ATHLETE_AFFILIATIONS[2].date_debut='2026-99-99';data.ATHLETE_AFFILIATIONS[5].date_fin='1900-01-01';data.ATHLETE_AFFILIATIONS[8].date_debut='2099-01-01';data.ATHLETE_LICENCES[0].date_delivrance=''}
 if(variant==='different-owner')data.ATHLETE_LICENCES[2].id_affiliation_athlete='AF-1-3';
 if(variant==='zero-ids')for(const row of [...data.ATHLETES,...data.ATHLETE_AFFILIATIONS,...data.ATHLETE_LICENCES]){if(row.id_athlete==='SYN-000000')row.id_athlete='0001';else if(row.id_athlete==='SYN-000001')row.id_athlete='1'}
 if(variant==='keys-with-colons'){data.ATHLETES[0].id_athlete='a:b';data.ATHLETES[1].id_athlete='a';data.ATHLETE_LICENCES[0].id_athlete='a:b';data.ATHLETE_LICENCES[0].id_saison='c';data.ATHLETE_LICENCES[3].id_athlete='a';data.ATHLETE_LICENCES[3].id_saison='b:c'}
 if(variant==='inactive')for(const row of data.ATHLETE_LICENCES)row.id_statut_licence='STL002';
 if(variant==='unknown-sex')for(const row of data.ATHLETES)row.id_sexe='SEX099';
 if(variant==='legacy-ligue'){data.ENTENTES=[];for(const club of data.CLUBS)club.id_ligue_historique='L1'}
 const before=services(data,true),after=services(data);
 for(const scope of [{role:'federal'},{role:'ligue',ligueId:'L1'},{role:'entente',ententeId:'E1'}])for(const readerScoped of [false,true]){
  const user=readerScoped&&scope.role!=='federal'?(scope.role==='ligue'?{idLigue:scope.ligueId}:{idEntente:scope.ententeId}):null;
  const preparedBefore=await outcome(()=>before.setScope(user)),preparedAfter=await outcome(()=>after.setScope(user));assert.deepEqual(preparedAfter,preparedBefore,'Scope preparation '+variant);
  if(!preparedAfter.ok){comparisons++;continue}before.reset();after.reset();
  assert.deepEqual(await outcome(()=>after.licences.athleteLicenceClubSummary(scope,after.deps)),await outcome(()=>before.licences.athleteLicenceClubSummary(scope,before.deps)),variant+JSON.stringify(scope));assert.deepEqual(after.reads,before.reads);comparisons++;
 }
 cases.push({variant,passed:true});
}
// Deterministic reordering, ties and duplicates: compare exact array order too.
for(let seed=1;seed<=32;seed++){
 const data=fixture(24);let random=seed;const next=()=>{random=(Math.imul(random,1664525)+1013904223)>>>0;return random};
 for(const row of data.ATHLETES)row.nom_complet=['Alpha','Élodie','alpha','Même nom'][next()%4];
 for(const row of data.ATHLETE_LICENCES){row.date_delivrance=['2026-01-02','2026-02-01','', '2025-12-31'][next()%4];if(next()%7===0)row.id_affiliation_athlete='MISSING';if(next()%5===0)data.ATHLETE_LICENCES.push({...row,id_licence:'DUP-'+row.id_licence,date_delivrance:'2026-03-01'});if(data.ATHLETE_LICENCES.length>100)break}
 for(let i=data.ATHLETE_LICENCES.length-1;i>0;i--){const j=next()%(i+1);[data.ATHLETE_LICENCES[i],data.ATHLETE_LICENCES[j]]=[data.ATHLETE_LICENCES[j],data.ATHLETE_LICENCES[i]]}
 const before=services(data,true),after=services(data);
 for(const scope of [{role:'federal'},{role:'ligue',ligueId:'L1'},{role:'entente',ententeId:'E1'}]){assert.deepEqual(await after.licences.athleteLicenceClubSummary(scope,after.deps),await before.licences.athleteLicenceClubSummary(scope,before.deps),'seed '+seed);comparisons++}
}
for(const source of ['ATHLETE_LICENCES','ATHLETE_AFFILIATIONS','ATHLETES','EQUIPES','CLUBS','ENTENTES','LIGUES','SAISON','STATUT_LICENCE','SEXES']){
 const before=services(fixture(2),true),after=services(fixture(2));const failing=s=>({...s.deps,readRows:async p=>{if(p.sheet===source)throw Error('Synthetic source failure '+source);return s.deps.readRows(p)}});
 assert.deepEqual(await outcome(()=>after.licences.athleteLicenceClubSummary({role:'federal'},failing(after))),await outcome(()=>before.licences.athleteLicenceClubSummary({role:'federal'},failing(before))));comparisons++;
}
fs.writeFileSync(path.join(__dirname,'mesures/comparisons.json'),JSON.stringify({utc:new Date().toISOString(),comparisons,cases,randomSeeds:32,sourceFailures:10,realExternalCalls:0},null,2));console.log(JSON.stringify({comparisons,cases:cases.length,randomSeeds:32,sourceFailures:10}));
}
main().catch(e=>{console.error(e);process.exitCode=1});
