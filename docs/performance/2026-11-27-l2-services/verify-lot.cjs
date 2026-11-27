const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../../..'),study=path.resolve(__dirname,'../2026-11-27-cpu-fluidite'),l1=path.resolve(__dirname,'../2026-11-27-l1-reprises');
const baseline=JSON.parse(fs.readFileSync(path.join(study,'mesures/bases-after.json'),'utf8'));
const allowed=new Set(['app/dashboard/athletes/page.tsx','components/dashboard/affiliations-panel.tsx','lib/resume-refresh.ts','lib/licences.ts','lib/affiliations.ts']);
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'),changes=[];
for(const file of ['licences','affiliations'])assert.equal(hash(path.join(__dirname,file+'.before.txt')),baseline.repos.FEBACO.files['lib/'+file+'.ts'],'Unexpected before-lot source drift');
const l1patch=fs.readFileSync(path.join(l1,'lot.patch'),'utf8');
for(const file of ['app/dashboard/athletes/page.tsx','components/dashboard/affiliations-panel.tsx','lib/resume-refresh.ts']){
 const chunk=l1patch.split('diff --git a/'+file+' b/'+file+'\n')[1]?.split('\ndiff --git ')[0];assert.ok(chunk,file);
 const expected=chunk.match(/index [a-f0-9]+\.\.([a-f0-9]+)/)?.[1];assert.ok(expected,file);
 const actual=cp.execFileSync('git',['hash-object','--',file],{cwd:root,encoding:'utf8'}).trim();assert.ok(actual.startsWith(expected),'L1 changed: '+file);
}
for(const [name,repo] of Object.entries(baseline.repos)){
 const git=args=>cp.execFileSync('git',['-c',`safe.directory=${repo.path.replaceAll('\\','/')}`,...args],{cwd:repo.path,encoding:'utf8',maxBuffer:8*1024*1024}).trim();
 assert.equal(git(['rev-parse','HEAD']),repo.sha);assert.equal(git(['branch','--show-current']),repo.branch);
 const names=git(['ls-files','--cached','--others','--exclude-standard']).split(/\r?\n/).filter(f=>/^(app|components|lib|hooks)\/|^(proxy\.ts|middleware\.ts|package(-lock)?\.json|next\.config\.[^/]+|tsconfig\.json)$/.test(f)&&fs.existsSync(path.join(repo.path,f)));
 for(const file of new Set([...Object.keys(repo.files),...names])){
  const full=path.join(repo.path,file),now=fs.existsSync(full)?hash(full):null;
  if(now!== (repo.files[file]||null)){changes.push({repo:name,file});assert.ok(name==='FEBACO'&&allowed.has(file),`Unexpected application change ${name}/${file}`)}
 }
}
let patch='';
for(const [before,file] of [['licences.before.txt','lib/licences.ts'],['affiliations.before.txt','lib/affiliations.ts'],[null,'tests/licences-individual-work.test.ts']]){
 const result=cp.spawnSync('git',['diff','--no-index','--no-ext-diff','--',before?path.join(__dirname,before):'/dev/null',path.join(root,file)],{encoding:'utf8'});
 assert.ok(result.status===0||result.status===1,result.stderr);patch+=result.stdout.replace(/^diff --git .*$/m,`diff --git a/${file} b/${file}`).replace(/^--- .*$/m,before?`--- a/${file}`:'--- /dev/null').replace(/^\+\+\+ .*$/m,`+++ b/${file}`);
}
fs.writeFileSync(path.join(__dirname,'lot.patch'),patch);
const bench=JSON.parse(fs.readFileSync(path.join(__dirname,'mesures/benchmark.json'),'utf8'));
assert.equal(bench.results.length,16);assert.equal(bench.comparisons.length,8);for(const r of bench.results)assert.equal(r.samples.length,9);
assert.ok(bench.comparisons.every(r=>r.equivalent));
for(const before of bench.results.filter(r=>r.variant==='before')){
 const after=bench.results.find(r=>r.variant==='after'&&r.scenario===before.scenario&&r.athletes===before.athletes);
 assert.ok(after);assert.equal(after.jsonBytes,before.jsonBytes);assert.equal(after.logicalReadsPerCall,before.logicalReadsPerCall);
}
const checks=JSON.parse(fs.readFileSync(path.join(__dirname,'mesures/checks.json'),'utf8')),edge=JSON.parse(fs.readFileSync(path.join(__dirname,'mesures/edge-checks.json'),'utf8'));
assert.equal(checks.passed,11);assert.equal(edge.comparisons,305);
const work=JSON.parse(fs.readFileSync(path.join(__dirname,'mesures/work-final.json'),'utf8'));
for(const result of work.results.filter(r=>r.variant==='after')){assert.ok(result.names<=6);assert.ok(result.formatters<=1)}
for(const name of fs.readdirSync(__dirname).filter(n=>n.endsWith('.cjs')))cp.execFileSync(process.execPath,['--check',path.join(__dirname,name)],{stdio:'pipe'});
fs.writeFileSync(path.join(__dirname,'mesures/preservation.json'),JSON.stringify({utc:new Date().toISOString(),changesComparedToStudy:changes,L1Unchanged:true,otherApplicationSourcesUnchanged:true,lotSources:['lib/licences.ts','lib/affiliations.ts'],cpuSamples:144,equivalentPairedScenarios:8},null,2));
console.log(JSON.stringify({preserved:true,L1Unchanged:true,lotSources:2,samples:144,pairedScenarios:8,patch:'lot.patch'}));
