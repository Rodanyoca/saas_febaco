const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../../..'),study=path.resolve(__dirname,'../2026-11-27-cpu-fluidite');
const baseline=JSON.parse(fs.readFileSync(path.join(study,'mesures/bases-after.json'),'utf8'));
const allowed=new Set(['app/dashboard/athletes/page.tsx','components/dashboard/affiliations-panel.tsx','lib/resume-refresh.ts']);
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');const changes=[];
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
for(const [before,file] of [['athletes.before.txt','app/dashboard/athletes/page.tsx'],['affiliations.before.txt','components/dashboard/affiliations-panel.tsx'],[null,'lib/resume-refresh.ts'],[null,'tests/resume-refresh.test.ts']]){
 const result=cp.spawnSync('git',['diff','--no-index','--no-ext-diff','--',before?path.join(__dirname,before):'/dev/null',path.join(root,file)],{encoding:'utf8'});
 assert.ok(result.status===0||result.status===1,result.stderr);let diff=result.stdout;
 diff=diff.replace(/^diff --git .*$/m,`diff --git a/${file} b/${file}`).replace(/^--- .*$/m,before?`--- a/${file}`:'--- /dev/null').replace(/^\+\+\+ .*$/m,`+++ b/${file}`);patch+=diff;
}
fs.writeFileSync(path.join(__dirname,'lot.patch'),patch);
fs.writeFileSync(path.join(__dirname,'preservation.json'),JSON.stringify({utc:new Date().toISOString(),changes,otherApplicationSourcesUnchanged:true,sourceBase:baseline.utc},null,2));
console.log(JSON.stringify({preserved:true,changes,patch:'lot.patch'}));
