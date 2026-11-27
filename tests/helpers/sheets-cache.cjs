// Closed real-source harness. Synthetic cells only; no credentials or network.
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const root=path.resolve(__dirname,'../..');
const compiledSources=new Map();
function createSheetsHarness(options={}){
 const state={now:0,version:1,fail:null,calls:[],writeCalls:0,hold:null,allowWrites:false,cells:null};
 const client={spreadsheets:{values:{batchGet:async params=>{
  const version=state.version,fail=state.fail,hold=state.hold;state.calls.push({ranges:[...params.ranges],version});if(hold)await hold;if(fail)throw fail;
  return{data:{valueRanges:params.ranges.map(()=>({values:state.cells??[['id','version'],['ROW',String(version)]]}))}};
 },get:async()=>{if(!state.allowWrites)throw Error('Unsimulated write-side read');return{data:{values:[['id','version'],['ROW',String(state.version)]]}}},update:async()=>{if(!state.allowWrites)throw Error('Real writes forbidden');state.writeCalls++;state.version++;return{data:{}}}}}};
 class RequestError extends Error{constructor(code,message,status,retryable,cause){super(message);Object.assign(this,{code,status,retryable,cause})}}
 const stubs={'lib/google-clients':{getSheetsReadClient:()=>client,getSheetsWriteClient:()=>client},'lib/google-request':{getGoogleRequestConfig:()=>({timeoutMs:10000}),executeGoogleRequest:async p=>p.run(),GoogleRequestError:RequestError}};
 const NativeDate=Date;class ClockDate extends NativeDate{constructor(...args){super(...(args.length?args:[state.now]))}static now(){return state.now}}
 const env=Object.fromEntries(['ACTEURS','REFERENTIEL','STRUCTURE','AFFILIATIONS','LICENCES','USERS','COMPETITIONS','ACTIVITES','DOCUMENTS','EQUIPE_NATIONALE'].map(key=>['GOOGLE_SHEETS_'+key+'_ID','SYNTHETIC-'+key]));
 const modules=new Map();function load(spec,from=path.join(root,'index.ts')){
  if(spec.startsWith('node:'))return require(spec);if(spec==='server-only')return{};
  const base=spec.startsWith('@/')?path.join(root,spec.slice(2)):spec.startsWith('.')?path.resolve(path.dirname(from),spec):null;if(!base)throw Error('External module forbidden: '+spec);
  const key=path.relative(root,base).replaceAll('\\','/').replace(/\.tsx?$/,'');if(Object.hasOwn(stubs,key))return stubs[key];
  const file=[base,base+'.ts',base+'.tsx'].find(f=>fs.existsSync(f)&&fs.statSync(f).isFile());if(!file)throw Error('Missing source '+key);if(modules.has(file))return modules.get(file).exports;
  const module={exports:{}};modules.set(file,module);const source=key==='lib/google-sheets'&&options.source?options.source:fs.readFileSync(file,'utf8'),cached=compiledSources.get(file),js=cached?.source===source?cached.js:ts.transpileModule(source,{fileName:file,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;compiledSources.set(file,{source,js});
  new Function('require','module','exports','process','Date',js)(s=>load(s,file),module,module.exports,{env},ClockDate);return module.exports;
 }
 return{state,read:load('@/lib/google-sheets'),context:load('@/lib/auth/data-context'),scope:load('@/lib/auth/territorial-scope'),client,RequestError};
}
const tick=async()=>{await Promise.resolve();await Promise.resolve()};
function gate(h){let release;h.state.hold=new Promise(r=>release=r);return()=>{h.state.hold=null;release()}}
module.exports={createSheetsHarness,tick,gate};
