// Captures this lot's exact local base, never HEAD and never overwrites it.
const fs=require('node:fs'),path=require('node:path');
const out=__dirname,root=path.resolve(out,'../../..'),study=path.resolve(out,'../2026-11-27-cpu-fluidite/scripts');
for(const file of ['licences','affiliations']){const dest=path.join(out,file+'.before.txt');if(!fs.existsSync(dest))fs.copyFileSync(path.join(root,'lib',file+'.ts'),dest)}
let s=fs.readFileSync(path.join(study,'services.cjs'),'utf8');
s=s.replace("require('./loader.cjs')","require('../2026-11-27-cpu-fluidite/scripts/loader.cjs')");
const start=s.indexOf(' const transforms=prototype?{'),end=s.indexOf(' const loader=factory',start);
if(start<0||end<0)throw Error('Diagnostic seam changed');
s=s.slice(0,start)+` const transforms=prototype?Object.fromEntries(['licences','affiliations'].map(name=>['lib/'+name,()=>require('node:fs').readFileSync(require('node:path').join(__dirname,name+'.before.txt'),'utf8')])):{};\n`+s.slice(end);
fs.writeFileSync(path.join(out,'services.cjs'),s);
let b=fs.readFileSync(path.join(study,'benchmark.cjs'),'utf8');
b=b.replace("require('./fixtures.cjs')","require('../2026-11-27-cpu-fluidite/scripts/fixtures.cjs')")
 .replace("path.resolve(__dirname,'../mesures')","path.resolve(__dirname,'mesures')")
 .replace('current=services(data),prototype=services(data,true)','current=services(data,true),prototype=services(data)')
 .replace('for(const scenario of scenarios){','for(const scenario of scenarios.filter(s=>s.pair)){')
 .replace("prototype:'in-memory TS transformation in diagnostic loader only; not delivered application code'","variants:'before = captured before-lot sources; after = actual implemented sources; no prototype code substituted'")
 .replace("['current','prototype']:['current']", "['before','after']:['before']")
 .replace('instances={current,prototype}', 'instances={before:current,after:prototype}');
fs.writeFileSync(path.join(out,'benchmark.cjs'),b);
let c=fs.readFileSync(path.join(study,'../../2026-11-26-cpu-fluidite/scripts/checks.cjs'),'utf8');
c=c.replace("require('./fixtures.cjs')","require('../2026-11-27-cpu-fluidite/scripts/fixtures.cjs')").replace("require('./loader.cjs')","require('../2026-11-27-cpu-fluidite/scripts/loader.cjs')").replace("path.resolve(__dirname,'../mesures')","path.resolve(__dirname,'mesures')");
fs.writeFileSync(path.join(out,'checks.cjs'),c);
