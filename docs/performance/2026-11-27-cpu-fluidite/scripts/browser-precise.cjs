// Reuses the study's real component harness; changes only diagnostic observation.
const fs=require('node:fs'),path=require('node:path'),{createRequire}=require('node:module');
const out=path.resolve(__dirname,'..'),original=path.resolve(out,'../2026-11-26-cpu-fluidite/scripts/browser.cjs');
let source=fs.readFileSync(original,'utf8');
function replaceOnce(before,after){if(!source.includes(before)||source.indexOf(before)!==source.lastIndexOf(before))throw Error('Diagnostic seam changed: '+before.slice(0,60));source=source.replace(before,after)}
replaceOnce("path.resolve(__dirname,'../mesures/browser')",JSON.stringify(path.join(out,'mesures/browser')));
replaceOnce("const url=new URL(String(args[0]),location.href);push('fetch-start'", "const url=new URL(String(args[0]),location.href);const requestId=window.__requestSequence=(window.__requestSequence||0)+1;push('fetch-start'");
replaceOnce("push('fetch-start',{path:","push('fetch-start',{requestId,path:");
replaceOnce("push('fetch-response',{path:url.pathname,status:r.status});return r", "push('fetch-response',{requestId,path:url.pathname,status:r.status});const readJson=r.json.bind(r);r.json=async()=>{const data=await readJson();push('json-ready',{requestId,path:url.pathname,status:r.status});return data};return r");
replaceOnce("push('fetch-error',{path:","push('fetch-error',{requestId,path:");
fs.mkdirSync(path.join(out,'mesures'),{recursive:true});
new Function('require','__dirname',source)(createRequire(original),path.dirname(original));
