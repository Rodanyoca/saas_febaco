// Real handler and local auth helpers, closed I/O. No real users, cookies or Google writes.
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const root=path.resolve(__dirname,'../..'),compiled=new Map();
function loginHarness(){
 const state={user:{idUser:'SYN-U',statut:'ACTIF',passwordHash:'synthetic-known-hash',sessionVersion:1,doitChangerMotDePasse:false,estSuperAdmin:false},attempts:[],grants:[],reads:0,verifies:0,dummyHashes:0,sessions:0,updates:0,audits:0,recorded:[],delays:[],logs:[],snapshotFail:false,configFail:false,auditFail:false,sessionFail:false,verifyFail:null,lastPassword:null,lastEmail:null,correctPassword:' Synthetic password with spaces 123! '};
 class PasswordHashError extends Error{}
 const adapter={updateRow:async()=>{state.updates++}};
 const stubs={
  'next/server':{NextResponse:{json:(value,init={})=>new Response(JSON.stringify(value),{...init,headers:{'content-type':'application/json',...init.headers}})}},
  'lib/auth-session':{createSession:async()=>{if(state.sessionFail)throw Error('Synthetic session failure');state.sessions++}},
  'lib/auth/config':{sessionSecret:()=>{if(state.configFail)throw Error('Synthetic missing configuration');return 'synthetic-session-key-only-1234567890'}},
  'lib/auth/password':{PasswordHashError,hashPassword:async()=>{state.dummyHashes++;return 'synthetic-dummy-hash'},verifyPassword:async(password,hash)=>{state.verifies++;state.lastPassword=password;if(state.verifyFail)throw state.verifyFail;return hash==='synthetic-known-hash'&&password===state.correctPassword}},
  'lib/users/data':{getAuthenticationSnapshot:async email=>{state.reads++;state.lastEmail=email;if(state.snapshotFail)throw Error('Synthetic source outage: not public');return{user:state.user,attempts:state.attempts,authorizations:state.grants,adapter}}},
  'lib/users/repository':{UsersRepository:class{async appendAuthAttempt(row){state.recorded.push(row.resultat)}async appendAuditLog(){if(state.auditFail)throw Error('Synthetic audit outage');state.audits++}}},
 };
 const modules=new Map(),NativeDate=Date,now=Date.UTC(2026,10,27,12);
 class FixedDate extends NativeDate{constructor(...args){super(...(args.length?args:[now]))}static now(){return now}}
 function load(spec,from=path.join(root,'index.ts')){
  if(Object.hasOwn(stubs,spec))return stubs[spec];if(spec.startsWith('node:'))return require(spec);const base=spec.startsWith('@/')?path.join(root,spec.slice(2)):spec.startsWith('.')?path.resolve(path.dirname(from),spec):null;if(!base)throw Error('Unsimulated dependency '+spec);
  const key=path.relative(root,base).replaceAll('\\','/').replace(/\.tsx?$/,'');if(Object.hasOwn(stubs,key))return stubs[key];const file=[base,base+'.ts',base+'.tsx'].find(f=>fs.existsSync(f)&&fs.statSync(f).isFile());if(!file)throw Error('Missing source '+key);if(modules.has(file))return modules.get(file).exports;
  const source=fs.readFileSync(file,'utf8'),cached=compiled.get(file),js=cached?.source===source?cached.js:ts.transpileModule(source,{fileName:file,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;compiled.set(file,{source,js});const module={exports:{}};modules.set(file,module);
  // Replace only the wait adapter; keep the actual attempt and lockout rules.
  new Function('require','module','exports','process','Date','setTimeout','console',js)(s=>load(s,file),module,module.exports,{env:{AUTH_TELEMETRY_HMAC_KEY:'synthetic-independent-telemetry-key-only-123456'}},FixedDate,(fn,ms)=>{state.delays.push(ms);queueMicrotask(fn)},{error:(...args)=>state.logs.push(args),warn:(...args)=>state.logs.push(args)});return module.exports;
 }
 const route=load('@/app/api/auth/login/route'),telemetry=load('@/lib/auth/telemetry-hash');
 return{state,now,PasswordHashError,pseudo:email=>telemetry.pseudonymizeTelemetry(email,'synthetic-independent-telemetry-key-only-123456'),async post(body,options={}){const request=new Request('https://fixture.invalid/api/auth/login',{method:'POST',headers:{origin:options.origin||'https://fixture.invalid','content-type':'application/json'},body:options.raw??JSON.stringify(body)}),response=await route.POST(request);return{status:response.status,body:await response.json(),headers:response.headers}}};
}
module.exports={loginHarness};
