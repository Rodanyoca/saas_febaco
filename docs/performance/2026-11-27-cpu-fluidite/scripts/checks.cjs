// Actual services, same synthetic fixture suite; keep 26 November evidence immutable.
const fs=require('node:fs'),path=require('node:path'),{createRequire}=require('node:module');
const original=path.resolve(__dirname,'../../2026-11-26-cpu-fluidite/scripts/checks.cjs');
let source=fs.readFileSync(original,'utf8');const seam="path.resolve(__dirname,'../mesures')";if(source.indexOf(seam)<0||source.indexOf(seam)!==source.lastIndexOf(seam))throw Error('Diagnostic seam changed');source=source.replace(seam,JSON.stringify(path.resolve(__dirname,'../mesures')));
new Function('require','__dirname',source)(createRequire(original),path.dirname(original));
