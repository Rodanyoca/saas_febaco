const fs=require('node:fs'),path=require('node:path');const root=path.resolve(__dirname,'../../..');
for(const [source,name] of [['lib/google-sheets.ts','google-sheets.before.txt'],['tests/sheets-quota.test.ts','sheets-quota.before.txt']]){const dest=path.join(__dirname,name);if(!fs.existsSync(dest))fs.copyFileSync(path.join(root,source),dest)}
let services=fs.readFileSync(path.join(__dirname,'../2026-11-27-l4-table/services.cjs'),'utf8');const t=services.indexOf(' const transforms='),end=services.indexOf(' const loader=factory',t);services=services.slice(0,t)+' const transforms={};\n'+services.slice(end);fs.writeFileSync(path.join(__dirname,'services.cjs'),services);
let checks=fs.readFileSync(path.join(__dirname,'../2026-11-27-l3-synthese/checks.cjs'),'utf8');const a=checks.indexOf(" await check('services et prototypes"),b=checks.indexOf(" await check('API Athlètes",a);if(a<0||b<0)throw Error('Legacy diagnostic changed');checks=checks.slice(0,a)+checks.slice(b);
checks=checks.replace("assert.equal(b[0].version,'3');assert.equal(after[0].version,'3');","assert.equal(b[0].version,'4');assert.equal(after[0].version,'4');")
 .replace('assert.equal(calls-before,2);','assert.equal(calls-before,1);')
 .replace('invalidationInFlightReinsertsOld:true,freshMayJoinPendingOrdinary:true,singleVsBatchConcurrentCalls:2','invalidationInFlightReinsertsOld:false,freshMayJoinPendingOrdinary:false,singleVsBatchConcurrentCalls:1');
fs.writeFileSync(path.join(__dirname,'checks.cjs'),checks);fs.mkdirSync(path.join(__dirname,'mesures'),{recursive:true});
