// Real FEBACO page; local HTTP fixture only. No business network or real sessions.
const fs=require('node:fs/promises'),sync=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),reference=path.resolve(root,'../fevoco-managment');
const {chromium}=require(path.join(reference,'node_modules/@playwright/test'));
const prefix=sync.readFileSync(path.join(__dirname,'verify-login-ui.cjs'),'utf8').split('async function main()')[0];
const {bundle}=new Function('require','__dirname',prefix+'\nreturn {bundle};')(require,__dirname);
const out=path.join(root,'docs/reprise-febaco-2026-11-24/licences-kpi-disposition-preuves');
const counts={total:3,hommes:2,femmes:1,actives:1,nonActives:2};
const payload={clubs:Array.from({length:25},(_,i)=>({id:String(i).padStart(3,'0'),label:`Club ${i}`,ligueId:i%2?'G1':'G2',ligueLabel:i%2?'Ligue 1':'Ligue 2',ententeId:'E',ententeLabel:'Entente'})),seasons:[{id:'S',label:'2026'}],summary:[{clubId:'000',seasonId:'S',...counts}],kpiSeasons:[{seasonId:'S',...counts}]};
async function main(){
 await fs.mkdir(out,{recursive:true});const fixture=await bundle('licences-kpi',root,path.join(root,'app/dashboard/licences/page.tsx'));
 const wrapper=path.join(root,'.tmp/licence-reference.tsx');
 await fs.writeFile(wrapper,`import React from 'react';import {AthleteLicencesClient} from ${JSON.stringify(path.join(reference,'components/licences/athlete-licences-client.tsx').replaceAll('\\','/'))};export default function Fixture(){return <AthleteLicencesClient error="" rows={[]} creation={{clubs:[],seasons:[]}}/>}`);
 const ref=await bundle('licences-kpi-reference',reference,wrapper);
 const cssNames=(await fs.readdir(path.join(root,'.next/static'),{recursive:true})).filter(n=>n.endsWith('.css')),css=(await Promise.all(cssNames.map(n=>fs.readFile(path.join(root,'.next/static',n),'utf8')))).join('\n');
 const server=http.createServer((req,res)=>{if(req.url==='/bundle.js'||req.url==='/reference.js'){res.setHeader('Content-Type','text/javascript');res.end(req.url==='/reference.js'?ref.js:fixture.js);return}res.setHeader('Content-Type','text/html; charset=utf-8');res.end(`<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style></head><body><div id="root"></div><script src="${req.url==='/reference'?'/reference.js':'/bundle.js'}"></script></body></html>`)});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,browser=await chromium.launch({headless:true}),errors=[],results=[];
 try{
 for(const [name,width] of [['desktop',1440],['mobile',390]]){
  const page=await browser.newPage({viewport:{width,height:1000}});let calls=0,release,mode='held';page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{const url=new URL(route.request().url());if(url.origin!==origin)return route.abort();if(url.pathname.startsWith('/api/')){assert.equal(url.pathname+url.search,'/api/licences?view=summary');calls++;if(mode==='held')await new Promise(r=>release=r);return route.fulfill({status:mode==='error'?503:200,contentType:'application/json',body:JSON.stringify(mode==='empty'?{...payload,kpiSeasons:[],summary:[]}:payload)})}return route.continue()});
  await page.goto(origin);const section=page.getByRole('region',{name:'Indicateurs globaux des licences'});
  await section.locator('[aria-label="Chargement"]').first().waitFor();assert.equal(await section.locator('[aria-label="Chargement"]').count(),5);assert.equal(await section.locator('p.text-2xl').count(),0);
  release();await section.getByText('3',{exact:true}).waitFor();assert.deepEqual(await section.locator('p.text-2xl').allTextContents(),['3','2','1','1','2']);assert.equal(calls,1);
  const seasonBox=await page.locator('#season').boundingBox(),kpiBox=await section.boundingBox();assert(seasonBox.y+seasonBox.height<=kpiBox.y,'Season selector must precede KPI cards');
  await page.locator('#ligue').click();await page.getByRole('option',{name:'Ligue 1',exact:true}).click();assert.equal(await section.locator('p.text-2xl').first().innerText(),'3');assert.equal(calls,1);
  await page.locator('#season').click();await page.getByRole('option',{name:'2026',exact:true}).click();assert.equal(calls,1);
  await page.getByRole('button',{name:'Page suivante',exact:true}).click();assert.equal(await section.locator('p.text-2xl').first().innerText(),'3');assert.equal(calls,1);
  await page.getByRole('combobox',{name:'Nombre d’éléments par page'}).click();await page.getByRole('option',{name:'25',exact:true}).click();assert.equal(await section.locator('p.text-2xl').first().innerText(),'3');assert.equal(calls,1);
  await page.getByPlaceholder('Rechercher un club…').fill('absent');assert.equal(await section.locator('p.text-2xl').first().innerText(),'3');assert.equal(calls,1);
  await page.getByPlaceholder('Rechercher un club…').fill('');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Horizontal overflow');
  await page.evaluate(()=>{document.activeElement?.blur();window.scrollTo(0,0)});
  await page.screenshot({path:path.join(out,`${name}.png`),fullPage:true});
  mode='empty';await page.getByRole('button',{name:'Actualiser les licences',exact:true}).click();await section.getByText('0',{exact:true}).first().waitFor();assert.deepEqual(await section.locator('p.text-2xl').allTextContents(),['0','0','0','0','0']);
  mode='error';await page.getByRole('button',{name:'Actualiser les licences',exact:true}).click();await page.getByRole('alert').waitFor();assert.deepEqual(await section.locator('p.text-2xl').allTextContents(),['—','—','—','—','—']);
  const targetCardStyle=await section.locator('[data-slot="card-content"]').first().evaluate(el=>({padding:getComputedStyle(el).padding,labelSize:getComputedStyle(el.querySelector('p')).fontSize,valueSize:getComputedStyle(el.querySelector('p.text-2xl')).fontSize,valueWeight:getComputedStyle(el.querySelector('p.text-2xl')).fontWeight}));
  results.push({case:name,passed:true,calls,states:['loading','success','season-above-kpis','local-filters','pagination','page-size','search','empty','error'],horizontalOverflow:false});await page.close();
  const referencePage=await browser.newPage({viewport:{width,height:1000}});await referencePage.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());await referencePage.goto(origin+'/reference');await referencePage.getByText('Total des licences',{exact:true}).waitFor();assert.equal(await referencePage.locator('.grid.xl\\:grid-cols-5 > div').count(),5);
  const referenceCardStyle=await referencePage.locator('.grid.xl\\:grid-cols-5 [data-slot="card-content"]').first().evaluate(el=>({padding:getComputedStyle(el).padding,labelSize:getComputedStyle(el.querySelector('p')).fontSize,valueSize:getComputedStyle(el.querySelector('p.text-2xl')).fontSize,valueWeight:getComputedStyle(el.querySelector('p.text-2xl')).fontWeight}));assert.deepEqual(targetCardStyle,referenceCardStyle,'KPI card typography and padding must match FEVOCO');results[results.length-1].cardStyle=targetCardStyle;
  await referencePage.screenshot({path:path.join(out,`fevoco-${name}.png`),fullPage:true});await referencePage.close();
 }
 assert.deepEqual(errors,[]);await fs.writeFile(path.join(out,'validation.json'),JSON.stringify({utc:new Date().toISOString(),fixtureOnly:true,results,errors},null,2));
 }finally{await browser.close();await new Promise(r=>server.close(r))}
 console.log('KPI UI: desktop/mobile, loading/success/empty/error and local filters passed');
}
main().catch(e=>{console.error(e);process.exitCode=1});
