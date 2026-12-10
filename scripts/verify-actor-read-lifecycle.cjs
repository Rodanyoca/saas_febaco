// Real React components in Chromium; synthetic HTTP responses, no Google access.
const fs = require('node:fs/promises')
const path = require('node:path')
const http = require('node:http')
const assert = require('node:assert/strict')
const { build } = require('esbuild')
const { chromium } = require('../../fevoco-managment/node_modules/@playwright/test')
const root = path.resolve(__dirname, '..')

async function main() {
  const bundle = await build({
    absWorkingDir: root, bundle: true, write: false, platform: 'browser', jsx: 'automatic',
    stdin: { resolveDir: root, loader: 'tsx', contents: `
      import React from 'react'; import {createRoot} from 'react-dom/client';
      import Athletes from './app/dashboard/athletes/page';
      import Athlete from './app/dashboard/athletes/[id]/page';
      import Coach from './app/dashboard/coachs/[id]/page';
      import Medecin from './app/dashboard/medecins/[id]/page';
      import Officiel from './app/dashboard/officiels/[id]/page';
      import Arbitre from './app/dashboard/arbitres/[id]/page';
      const Page = {athletes:Athletes,athlete:Athlete,coach:Coach,medecin:Medecin,officiel:Officiel,arbitre:Arbitre}[new URLSearchParams(location.search).get('screen') || 'athletes'];
      createRoot(document.getElementById('root')!).render(<Page/>);
    ` },
    plugins: [{ name: 'next-fixture', setup(b) {
      b.onResolve({filter: /^next\/(navigation|link|image)$/}, a => ({path:a.path,namespace:'fixture'}))
      b.onLoad({filter:/.*/,namespace:'fixture'}, a => ({loader:'tsx',resolveDir:root,contents:a.path.endsWith('navigation')
        ? `export const useParams=()=>({id:'0001'});export const useRouter=()=>({back(){},push(){},refresh(){}});export const usePathname=()=>location.pathname;export const useSearchParams=()=>new URLSearchParams(location.search);`
        : `import React from 'react';export default function Element({fill,priority,...p}:any){return React.createElement('${a.path.endsWith('link')?'a':'img'}',p)}` }))
    }}],
  })
  const server = http.createServer((req,res) => {
    res.setHeader('Content-Type',req.url==='/bundle.js'?'text/javascript':'text/html; charset=utf-8')
    res.end(req.url==='/bundle.js'?bundle.outputFiles[0].contents:'<html><meta charset="utf-8"><style>[hidden]{display:none!important}</style><div id="root"></div><script src="/bundle.js"></script></html>')
  })
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  let browser
  const results=[], failures=[], errors=[]
  try {
    browser = await chromium.launch({headless:true})
    for (const screen of ['athletes','athlete','coach','medecin','officiel','arbitre']) {
      const page = await browser.newPage(), calls=[]
      let licenceFailure = false
      let affiliations=[]
      page.on('pageerror', e=>errors.push(`${screen}: ${e.message}`))
      await page.route('**/api/**', async route => {
        const request=route.request(), url=new URL(request.url()); calls.push(url.pathname+url.search)
        if(request.method()==='POST') {
          if(url.pathname==='/api/affiliations/athlete') {
            const item={...request.postDataJSON(),id:'A1',equipe:'Équipe Fixture',club:'Club Fixture',statut:'Active'}
            affiliations=[item]
            return route.fulfill({json:{affiliation:item}})
          }
          assert.equal(url.pathname,'/api/licences/renouveler','Only synthetic affiliation/licence mutations are supported')
          return route.fulfill({json:{licences:[{id_licence:'L1'}]}})
        }
        assert.equal(request.method(),'GET')
        const actor={id:'0001',nom:'Fixture',prenom:'Acteur',nomComplet:'Acteur Fixture',sexe:'M',statut:'ACTIF',dateNaissance:'2000-01-01'}
        let json
        if(url.pathname==='/api/auth/me') json={user:{role:'federal',typeUser:'ADMIN'}}
        else if(url.pathname==='/api/acteurs/referentiels') json={referentiels:{SEXES:[{id:'SEX001',label:'Masculin'}]}}
        else if(url.pathname==='/api/affiliations/referentiels') json={teams:[{id:'T1',label:'Équipe Fixture'}],statuses:[{id:'SAF001',label:'Active'}],functions:[],coachFunctions:[],entityTypes:[],entities:{}}
        else if(url.pathname.startsWith('/api/affiliations/')) json={affiliations}
        else if(url.pathname==='/api/athlete-licences') json={licences:[]}
        else if(url.pathname==='/api/actor-licences') {
          assert.equal(url.searchParams.get('actorId'),'0001')
          if(licenceFailure) return route.fulfill({status:503,json:{error:{message:'Fixture indisponible'}}})
          json={licenses:[]}
        }
        else if(url.pathname==='/api/licences') json={seasons:[{id:'S',label:'2026'}]}
        else if(url.pathname==='/api/licences/eligibilite') json={candidates:[{affiliationId:'A1',teamId:'T1',teamName:'Équipe Fixture',clubName:'Club Fixture',alreadyLicensed:false,previousNumber:'0007'}]}
        else {const key=url.pathname.slice(5);json={[key]:[actor],currentSeason:{id:'S',label:'2026'}}}
        await route.fulfill({json})
      })
      await page.goto(`http://127.0.0.1:${server.address().port}/?screen=${screen}`)
      await page.getByRole('heading',{name:screen==='athletes'?'Athlètes':/Fiche/i}).first().waitFor()
      await page.waitForTimeout(200)
      const initial=calls.length
      // Browser resume events, delivered in separate tasks as on a window switch.
      for(let i=0;i<3;i++) {
        await page.evaluate(()=>window.dispatchEvent(new Event('focus')))
        await page.waitForTimeout(30)
        await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')))
        await page.waitForTimeout(180)
      }
      const resumeExtra=calls.length-initial
      if(resumeExtra) failures.push(`${screen}: ${resumeExtra} extra reads on browser resume`)
      const beforeTabs=calls.length
      const tabs=page.getByRole('tab')
      const verifyAthleteActions = async () => {
          assert.equal(calls.filter(url=>url==='/api/licences?view=options').length,0,'Licence form options are deferred')
          await page.getByRole('button',{name:'Ajouter une affiliation',exact:true}).click()
          await page.getByPlaceholder('Rechercher une équipe').fill('Fixture')
          await page.getByRole('button',{name:/Équipe Fixture/}).click()
          await page.getByLabel('Date de début',{exact:true}).fill('2026-01-01')
          const beforeAffiliation=calls.length
          await page.getByRole('button',{name:'Créer',exact:true}).click()
          await page.getByRole('dialog').waitFor({state:'hidden'})
          await page.waitForTimeout(200)
          const affiliationCalls=calls.slice(beforeAffiliation)
          assert.equal(affiliationCalls.filter(url=>url.startsWith('/api/affiliations/athlete')).length,2,'One mutation and one affiliation confirmation read')
          assert.equal(affiliationCalls.filter(url=>url.startsWith('/api/athlete-licences')).length,1,'Changed affiliation refreshes licence validity once')
          if(await tabs.count()) await page.getByRole('tab',{name:'Licences',exact:true}).click()
          const beforeOpen=calls.length
          await page.getByRole('button',{name:'Ajouter / renouveler une licence',exact:true}).click()
          await page.getByRole('dialog').waitFor()
          await page.waitForTimeout(180)
          assert.equal(calls.length-beforeOpen,1,'Opening the licence form reads its options once')
          await page.getByLabel('Saison *',{exact:true}).selectOption('S')
          await page.getByText('Affiliation A1',{exact:false}).waitFor()
          const beforeSave=calls.length
          await page.getByRole('button',{name:'Enregistrer la licence',exact:true}).click()
          await page.getByRole('dialog').waitFor({state:'hidden'})
          await page.waitForTimeout(180)
          assert.deepEqual(calls.slice(beforeSave),['/api/licences/renouveler','/api/athlete-licences?athleteId=0001'],'Saving a licence only refreshes its history')
      }
      if(await tabs.count()) {
        for(const label of ['Affiliations','Licences']) {
          const tab=page.getByRole('tab',{name:label,exact:true})
          if(await tab.count()) {await tab.click();await page.waitForTimeout(180)}
        }
        const firstVisit=calls.length
        for(let round=0;round<2;round++) for(const label of ['Général','Affiliations','Licences']) {
          const tab=page.getByRole('tab',{name:label,exact:true})
          if(await tab.count()) {await tab.click();await page.waitForTimeout(180)}
        }
        const revisitExtra=calls.length-firstVisit
        if(revisitExtra) failures.push(`${screen}: ${revisitExtra} extra reads on tab revisits`)
        // Hidden contents retain state but must not remain focusable/visible.
        assert.equal(await page.locator('[role="tabpanel"]:visible').count(),1)
        if(screen==='athlete') {
          await page.getByRole('tab',{name:'Affiliations',exact:true}).click()
          await verifyAthleteActions()
        } else {
        const refresh=page.getByRole('button',{name:'Actualiser les licences',exact:true})
        const beforeRefresh=calls.length
        await refresh.click();await page.waitForTimeout(180)
        assert.equal(calls.length-beforeRefresh,1,'Manual refresh still reads exactly once')
        licenceFailure=true
        await refresh.click();await page.getByRole('alert').waitFor()
        licenceFailure=false
        await refresh.click();await page.getByRole('alert').waitFor({state:'hidden'})
        }
        results.push({screen,initial,resumeExtra,firstTabReads:firstVisit-beforeTabs,revisitExtra,calls})
      } else {
        if(screen==='athletes') {
          const beforeRefresh=calls.length
          await page.getByRole('button',{name:'Actualiser les athlètes',exact:true}).click()
          await page.waitForTimeout(180)
          assert.equal(calls.length-beforeRefresh,1)
          const beforeSeason=calls.length
          await page.evaluate(()=>window.dispatchEvent(new Event('febaco:season-changed')))
          await page.waitForTimeout(180)
          assert.equal(calls.length-beforeSeason,1,'Season invalidation still refreshes the list')
        } else {
          await verifyAthleteActions()
        }
        results.push({screen,initial,resumeExtra,calls})
      }
      await page.close()
    }
    assert.deepEqual(errors,[])
    const file=process.argv[2] || '.tmp/actor-read-lifecycle.json'
    await fs.mkdir(path.dirname(path.resolve(root,file)),{recursive:true})
    await fs.writeFile(path.resolve(root,file),JSON.stringify({results,failures,errors},null,2))
    console.log(JSON.stringify({results:results.map(({calls,...r})=>r),failures,errors},null,2))
    assert.deepEqual(failures,[])
  } finally { await browser?.close();await new Promise(resolve=>server.close(resolve)) }
}
main().catch(e=>{console.error(e.message);process.exitCode=1})
