const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const root=path.resolve(__dirname,'../../..'),l2=path.resolve(__dirname,'../2026-11-27-l2-services');
const saved=path.join(__dirname,'licences.before.txt');if(!fs.existsSync(saved))fs.copyFileSync(path.join(root,'lib/licences.ts'),saved);
const base=path.join(__dirname,'base.json');if(!fs.existsSync(base)){
 const repos={FEBACO:root,FEVOCO:path.resolve(root,'../fevoco-managment'),COC:path.resolve(root,'../../multisport/coc-managment')},records={};
 for(const[name,dir]of Object.entries(repos)){const git=args=>cp.execFileSync('git',['-c',`safe.directory=${dir.replaceAll('\\','/')}`,...args],{cwd:dir,encoding:'utf8',maxBuffer:8*1024*1024}).trim();records[name]={path:dir,branch:git(['branch','--show-current']),sha:git(['rev-parse','HEAD']),status:git(['status','--short']).split(/\r?\n/).filter(Boolean)}}
 fs.writeFileSync(base,JSON.stringify({utc:new Date().toISOString(),repos:records},null,2));
}
let service=fs.readFileSync(path.join(l2,'services.cjs'),'utf8');service=service.replace("['licences','affiliations'].map(name", "['licences'].map(name");fs.writeFileSync(path.join(__dirname,'services.cjs'),service);
fs.mkdirSync(path.join(__dirname,'mesures'),{recursive:true});
let checks=fs.readFileSync(path.join(l2,'checks.cjs'),'utf8');fs.writeFileSync(path.join(__dirname,'checks.cjs'),checks);
