// Executes actual TS sources with explicit, closed I/O seams. No application writes.
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const root=path.resolve(__dirname,'../../../..');
function factory({repo=root,stubs={},transforms={},env={},clock={value:Date.UTC(2026,10,26,9)}}={}){
 const modules=new Map();const NativeDate=Date;
 class FixedDate extends NativeDate {constructor(...args){super(...(args.length?args:[clock.value]))}static now(){return clock.value}}
 function resolve(spec,from){if(spec.startsWith('@/'))return path.join(repo,spec.slice(2));if(spec.startsWith('.'))return path.resolve(path.dirname(from),spec);return spec}
 function file(name){for(const p of [name,name+'.ts',name+'.tsx',name+'.js',name+'.cjs',path.join(name,'index.ts')])if(fs.existsSync(p)&&fs.statSync(p).isFile())return p;throw Error('Missing diagnostic source: '+name)}
 function load(spec,from=path.join(repo,'index.ts')){const resolved=resolve(spec,from),key=path.isAbsolute(resolved)?path.relative(repo,resolved).replaceAll('\\','/').replace(/\.(tsx?|c?js)$/,''):resolved;
  if(Object.hasOwn(stubs,key))return stubs[key];if(spec==='server-only')return {};if(spec.startsWith('node:'))return require(spec);if(!path.isAbsolute(resolved))throw Error('Closed external module: '+spec);
  const target=file(resolved);if(modules.has(target))return modules.get(target).exports;
  let source=fs.readFileSync(target,'utf8');if(transforms[key])source=transforms[key](source);
  const js=ts.transpileModule(source,{fileName:target,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
  const module={exports:{}};modules.set(target,module);
  new Function('require','module','exports','__filename','__dirname','process','Date',js)(name=>load(name,target),module,module.exports,target,path.dirname(target),{env},FixedDate);
  return module.exports;
 }
 return {load,clock};
}
module.exports={factory,root};
