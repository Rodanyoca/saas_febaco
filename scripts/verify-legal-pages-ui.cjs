// Real built Next server, anonymous pages only. All APIs/telemetry/third parties blocked.
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict'),{spawn}=require('node:child_process');
const root=path.resolve(__dirname,'..'),out=path.join(root,'docs/juridique/2026-11-29/preuves');
const {chromium}=require(path.join(root,'../fevoco-managment/node_modules/@playwright/test'));
async function main(){
 await fs.mkdir(out,{recursive:true});const origin='http://127.0.0.1:3191',results=[],errors=[],requests=[];
 const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p','3191'],{cwd:root,windowsHide:true,stdio:['ignore','pipe','pipe'],env:{...process.env,NEXT_TELEMETRY_DISABLED:'1'}});let exited=false;server.on('exit',()=>exited=true);server.stdout.on('data',()=>{});server.stderr.on('data',()=>{});let browser;
 try{
  let ready=false;for(let attempt=0;attempt<60;attempt++){if(exited)throw Error('Local verification server exited');try{const response=await fetch(origin+'/confidentialite');if(response.status===200){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,500));}assert(ready,'Local server not ready');
  for(const route of ['/confidentialite','/conditions-utilisation'])for(const method of ['GET','HEAD']){
   const response=await fetch(origin+route,{method,redirect:'manual',headers:{cookie:'febaco_session=invalid-synthetic-cookie'}});assert.equal(response.status,200);assert.equal(response.headers.get('location'),null);assert.equal(response.headers.get('set-cookie'),null);if(method==='GET'){const html=await response.text();assert(html.includes('Fédération de Basketball du Congo'));assert(html.includes('contact@febaco.cd'));}results.push({case:'anonymous-'+method+route,passed:true});
  }
  browser=await chromium.launch({headless:true});
  for(const [name,width] of [['desktop',1440],['mobile',390],['small-mobile',320]])for(const [route,title] of [['/confidentialite','Politique de confidentialité'],['/conditions-utilisation','Conditions d’utilisation']]){
   const page=await browser.newPage({viewport:{width,height:1000},reducedMotion:'reduce'});page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==origin||u.pathname.startsWith('/api/')||u.pathname.includes('/insights/')){requests.push({case:name+route,kind:u.origin!==origin?'external':u.pathname.startsWith('/api/')?'business':'telemetry',path:u.pathname});return r.abort()}return r.continue()});
   await page.goto(origin+route,{waitUntil:'networkidle'});await page.getByRole('heading',{name:title,exact:true,level:1}).waitFor();
   assert.equal(await page.locator('time').getAttribute('datetime'),'2026-11-29');assert(await page.getByRole('link',{name:'contact@febaco.cd',exact:true}).getAttribute('href')==='mailto:contact@febaco.cd');
   const text=await page.locator('body').innerText();assert(!/Google|Vercel|Next\.js|Supabase|PostgreSQL|\/api\/|FEVOCO|volleyball/i.test(text));assert(text.includes('Version de rédaction'));assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Horizontal overflow');
   assert.equal(await page.locator('script[src*="insights"]').count(),0,'No audience script on a legal page');
   assert.equal(await page.evaluate(()=>typeof window.va),'undefined');
   await page.keyboard.press('Tab');assert.equal(await page.locator(':focus').innerText(),'Retour à la connexion');assert(await page.locator(':focus').evaluate(el=>getComputedStyle(el).outlineStyle!=='none'));
   const target=route==='/confidentialite'?'6. Conservation : quatre ans':'4. Propriété du livrable, du logiciel et des contenus';await page.getByRole('link',{name:target,exact:true}).click();await page.getByRole('heading',{name:target,exact:true}).waitFor();assert((await page.url()).includes('#'));
   await page.evaluate(()=>{document.activeElement?.blur();window.scrollTo(0,0)});await page.screenshot({path:path.join(out,`${route.slice(1)}-${name}.png`),fullPage:true});
   results.push({case:name+route,passed:true,anonymous:true,noOverflow:true,noAudienceScript:true,keyboardFocus:true});await page.close();
  }
  // Follow the real links from login without submitting credentials. Existing login telemetry is blocked.
  const page=await browser.newPage({viewport:{width:1440,height:1000}});let phase='login';page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin||u.pathname.startsWith('/api/')||u.pathname.includes('/insights/')){if(phase==='legal'||u.pathname.startsWith('/api/'))requests.push({case:'login-links',kind:'unexpected',path:u.pathname});return r.abort()}return r.continue()});
  for(const [route,title] of [['/confidentialite','Politique de confidentialité'],['/conditions-utilisation','Conditions d’utilisation']]){
   phase='login';await page.goto(origin+'/login',{waitUntil:'networkidle'});phase='legal';await page.locator(`a[href="${route}"]`).click();await page.getByRole('heading',{name:title,exact:true,level:1}).waitFor();assert(new URL(page.url()).pathname===route);phase='login';await page.getByRole('link',{name:'Retour à la connexion',exact:true}).click();await page.getByRole('heading',{name:'Espace institutionnel',exact:true}).waitFor();results.push({case:'login-link'+route,passed:true});
  }
  await page.close();assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);await fs.writeFile(path.join(out,'validation.json'),JSON.stringify({utc:new Date().toISOString(),server:'real local production build',authenticated:false,results,errors,unexpectedRequests:requests,scope:'public legal pages and login links; no form submission, no real business operation'},null,2));console.log(`Legal pages: ${results.length} checks passed, no business/telemetry/external requests on legal pages.`);
 }finally{if(browser)await browser.close();const stopped=exited?Promise.resolve():new Promise(r=>server.once('exit',r));server.kill();await stopped;}
}
main().catch(e=>{console.error(e);process.exitCode=1});
