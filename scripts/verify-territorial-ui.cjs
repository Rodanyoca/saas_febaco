/* Real territorial components on local fixtures. Every API is simulated; no Google access. */
const fs = require('node:fs/promises'), path = require('node:path'), http = require('node:http'), assert = require('node:assert/strict')
const root = path.resolve(__dirname, '..'), reference = path.resolve(root, '../fevoco-managment')
const { webpack } = require('next/dist/compiled/webpack/webpack')
const { chromium } = require(path.join(reference, 'node_modules/@playwright/test'))
const out = path.join(root, '.next/cache/territorial-ui'), evidence = path.join(root, 'docs/reprise-febaco-2026-11-24/territoire-preuves')
const fixture = {
  ligues: Array.from({ length: 26 }, (_, i) => ({ id: String(i + 1).padStart(2, '0'), nom: `Ligue ${String(i + 1).padStart(2, '0')}`, provinceId: 'P1', id_province: 'P1', province: 'Province test', statut: i % 2 ? 'INACTIF' : 'ACTIF', anneeCreation: '2000', dateAffiliation: '2024-02-29' })),
  ententes: [{ id: '0101', id_ligue: '01', ligueId: '01', nom: 'Entente A', ligue: 'Ligue 01', ville: 'Ville test', statut: 'ACTIF' }],
  clubs: [{ id: '01', nom: 'Club A', id_entente: '0101', ententeId: '0101', ligueId: '01', entente: 'Entente A', ligue: 'Ligue 01', categorie: 'Senior', id_categorie_club: 'C1', version: 'Féminin', statut: 'ACTIF', equipeCount: '1' }],
  equipes: [{ id: '0101', nom: 'Équipe A', clubId: '01', club: 'Club A', categorie: 'Senior', genre: 'Féminin', statut: 'ACTIF' }],
}
const contacts = [{ role: 'Présidente', nom: 'Personne synthétique A', telephone: 'Non renseigné', email: 'Non renseigné', reference: '', principal: true }, { role: 'Secrétaire', nom: 'Personne synthétique B', telephone: 'Non renseigné', email: 'contact@example.invalid', reference: '', principal: false }]
function profile(kind, id) {
  const entity = fixture[kind].find(row => row.id === id) || fixture[kind][0]
  const ententes = kind === 'ligues' ? fixture.ententes.filter(row => row.ligueId === entity.id) : []
  const allowed = new Set(kind === 'ligues' ? ententes.map(row => row.id) : kind === 'ententes' ? [entity.id] : [entity.ententeId])
  const clubs = fixture.clubs.filter(row => allowed.has(row.ententeId)), clubIds = new Set(clubs.map(row => row.id))
  return { entity, ligue: kind === 'ligues' ? entity : fixture.ligues[0], entente: kind === 'ententes' ? entity : fixture.ententes[0], club: fixture.clubs[0], ententes, clubs, equipes: fixture.equipes.filter(row => clubIds.has(row.clubId)), contacts, contactsAvailable: true, relatedCities: 'Ville test', canEdit: true }
}
async function bundle(name, sourceRoot, entry) {
  const dir = path.join(out, name); await fs.mkdir(dir, { recursive: true })
  await fs.writeFile(path.join(dir, 'loader.cjs'), `const ts=require(${JSON.stringify(require.resolve('typescript'))});module.exports=function(s){return ts.transpileModule(s,{fileName:this.resourcePath,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText}`)
  await fs.writeFile(path.join(dir, 'navigation.ts'), `export const useRouter=()=>({push:(p:string)=>location.href=p,back:()=>history.back(),refresh(){}});export const useParams=()=>({id:'01'});export const usePathname=()=>location.pathname;export const useSearchParams=()=>new URLSearchParams(location.search);`)
  await fs.writeFile(path.join(dir, 'link.tsx'), `import React from 'react';export default function Link(p:any){return <a {...p}/>} `)
  await fs.writeFile(path.join(dir, 'entry.tsx'), entry)
  await new Promise((resolve, reject) => {
    const compiler = webpack({ mode: 'development', devtool: false, entry: path.join(dir, 'entry.tsx'), output: { path: dir, filename: 'bundle.js' }, resolve: { alias: { '@': sourceRoot, 'react': path.join(root, 'node_modules/react'), 'react-dom': path.join(root, 'node_modules/react-dom'), 'next/navigation': path.join(dir, 'navigation.ts'), 'next/link': path.join(dir, 'link.tsx') }, extensions: ['.tsx', '.ts', '.js'] }, module: { rules: [{ test: /\.tsx?$/, use: path.join(dir, 'loader.cjs') }] } })
    compiler.run((error, stats) => compiler.close(() => error || stats.hasErrors() ? reject(error || new Error(stats.toString({ all: false, errors: true }))) : resolve()))
  })
  return fs.readFile(path.join(dir, 'bundle.js'))
}
async function main() {
  await fs.mkdir(evidence, { recursive: true })
  const target = await bundle('target', root, `import React from'react';import{createRoot}from'react-dom/client';import{TerritorialManager}from'@/components/dashboard/territorial-manager';import Club from'@/app/dashboard/clubs/[id]/page';const kind=new URLSearchParams(location.search).get('kind')||'ligues';createRoot(document.getElementById('root')!).render(location.pathname==='/club-detail'?<Club/>:<TerritorialManager kind={kind as any}/>);`)
  const ref = await bundle('reference', reference, `import React from'react';import{createRoot}from'react-dom/client';import{LiguesClient}from'@/components/ligues/ligues-client';import{EntentesClient}from'@/components/ententes/ententes-client';import{ClubsClient}from'@/components/clubs/clubs-client';const f=${JSON.stringify(fixture)};const ligues=f.ligues.map(x=>({...x,idLigue:x.id,nomLigue:x.nom,idProvince:'P1',nomProvince:x.province}));const ententes=f.ententes.map(x=>({...x,idEntente:x.id,nomEntente:x.nom,idLigue:x.ligueId,nomLigue:x.ligue,pseudoEntente:'EA'}));const clubs=f.clubs.map(x=>({...x,idClub:x.id,nomClub:x.nom,idEntente:x.ententeId,nomLigue:x.ligue,pseudoEntente:x.entente}));const kind=new URLSearchParams(location.search).get('kind');createRoot(document.getElementById('root')!).render(kind==='ententes'?<EntentesClient ententes={ententes as any} ligues={ligues as any} clubs={clubs as any} athletes={[]}/>:kind==='clubs'?<ClubsClient clubs={clubs as any} ententes={ententes as any} categories={[]} sexes={[]}/>:<LiguesClient ligues={ligues as any} ententes={ententes as any} clubs={clubs as any} athletes={[]} provinceOptions={[]} relationsReady responsables={{}} responsablesReady/>);`)
  const cssDir = path.join(root, '.next/static/chunks')
  const css = (await Promise.all((await fs.readdir(cssDir)).filter(n => n.endsWith('.css')).map(n => fs.readFile(path.join(cssDir, n), 'utf8')))).join('\n')
  const server = http.createServer((req, res) => {
    if (req.url === '/bundle.js' || req.url === '/reference.js') { res.setHeader('Content-Type', 'text/javascript; charset=utf-8'); return res.end(req.url === '/bundle.js' ? target : ref) }
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    res.end(`<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}.bg-brand-gold{background:var(--primary)}.text-brand-gold{color:var(--primary)}</style></head><body><div id="root"></div><script>window.process={env:{NODE_ENV:'development'},browser:true}</script><script src="${req.url.startsWith('/reference') ? '/reference.js' : '/bundle.js'}"></script></body></html>`)
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const origin = `http://127.0.0.1:${server.address().port}`, results = [], errors = []
  let browser
  try {
    browser = await chromium.launch({ headless: true })
    async function open(url, viewport = { width: 1440, height: 1000 }, mode = {}) {
      const page = await browser.newPage({ viewport, reducedMotion: 'reduce' }), calls = []
      page.on('pageerror', e => { errors.push(e.message); console.error(e.message) })
      await page.route('**/api/**', async route => {
        const req = route.request(), u = new URL(req.url()), p = u.pathname
        calls.push({ method: req.method(), path: p })
        if (p === '/api/auth/me') return route.fulfill({ json: { user: { role: 'federal', typeUser: mode.viewer ? 'VIEWER' : 'ADMIN' } } })
        if (p === '/api/structure-territoriale/referentiels') return mode.referencesError ? route.fulfill({ status: 503, json: { error: 'Options indisponibles' } }) : route.fulfill({ json: { referentiels: { PROVINCES: [{ id: 'P1', label: 'Province test' }], VILLES: [{ id: 'V1', label: 'Ville test' }], CATEGORIES_CLUB: [{ id: 'C1', label: 'Senior' }], SEXES: [{ id: 'S1', label: 'Féminin' }] } } })
        if (p.startsWith('/api/affiliations/')) return route.fulfill({ json: { affiliations: [] } })
        if (p === '/api/athlete-affiliations') return route.fulfill({ json: { athletes: [], pagination: { page: 1, pageSize: 25, total: 0, totalPages: 1 } } })
        const match = p.match(/^\/api\/(ligues|ententes|clubs)(?:\/([^/]+))?$/)
        if (match) {
          const kind = match[1]
          if (req.method() !== 'GET') { mode.writes = (mode.writes || 0) + 1; if (mode.writeError) return route.fulfill({ status: 422, json: { error: { message: 'Nom requis', fields: { nom_ligue: 'Nom requis' } } } }); mode.saved = true; return route.fulfill({ status: 201, json: { entity: { id: '27', nom: 'Ligue ajoutée', statut: 'ACTIF' } } }) }
          if (mode.error || (mode.saved && mode.reloadError)) return route.fulfill({ status: 503, json: { error: 'Source temporairement indisponible' } })
          return route.fulfill({ json: match[2] ? { ...profile(kind, match[2]), canEdit: !mode.viewer, contactsAvailable: !mode.contactError } : { [kind]: mode.empty ? [] : fixture[kind] } })
        }
        return route.fulfill({ status: 404, json: { error: 'Unexpected fixture route' } })
      })
      await page.goto(origin + url)
      await page.getByRole('heading', { level: 1 }).waitFor()
      return { page, calls }
    }
    for (const [name, viewport] of [['desktop', { width: 1440, height: 1000 }], ['mobile', { width: 390, height: 844 }]]) {
      for (const kind of ['ligues', 'ententes', 'clubs']) {
        const { page } = await open('/?kind=' + kind, viewport)
        await page.getByRole('button', { name: `Ajouter une ${kind === 'ligues' ? 'ligue' : kind === 'ententes' ? 'entente' : 'club'}`, exact: true }).waitFor()
        await page.getByRole('button', { name: /^Modifier / }).first().waitFor()
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${kind} ${name}: overflow`)
        await page.screenshot({ path: path.join(evidence, `febaco-${kind}-${name}.png`), fullPage: true })
        await page.close()
        const r = await open('/reference?kind=' + kind, viewport)
        await r.page.getByRole('button', { name: /^Voir / }).first().waitFor()
        await r.page.screenshot({ path: path.join(evidence, `fevoco-${kind}-${name}.png`), fullPage: true })
        await r.page.close()
        results.push({ case: `layout-${kind}-${name}`, passed: true })
      }
    }
    const { page, calls } = await open('/?kind=ligues')
    await page.getByRole('button', { name: 'Voir Ligue 01', exact: true }).waitFor()
    const initialCalls = calls.length
    await page.getByRole('button', { name: 'Page suivante' }).click()
    await page.getByText('Page 2 sur 3', { exact: true }).waitFor()
    await page.getByRole('button', { name: 'Voir Ligue 11', exact: true }).click()
    await page.getByRole('heading', { name: /^Fiche Ligue/ }).waitFor()
    await page.getByText('Personne synthétique A', { exact: true }).waitFor()
    await page.screenshot({ path: path.join(evidence, 'febaco-ligue-detail-desktop.png'), fullPage: true })
    await page.getByRole('button', { name: 'Retour à la liste', exact: true }).click()
    await page.getByText('Page 2 sur 3', { exact: true }).waitFor()
    const afterProfile = calls.length
    assert.equal(afterProfile, initialCalls + 1)
    await page.getByRole('searchbox').fill('Introuvable')
    await page.getByText('Aucun résultat pour ces critères.', { exact: true }).last().waitFor()
    await page.getByRole('searchbox').fill('')
    await page.getByRole('combobox', { name: 'Statut', exact: true }).click()
    await page.getByRole('option', { name: 'INACTIF', exact: true }).click()
    assert.equal(calls.length, afterProfile)
    results.push({ case: 'local-search-filter-pagination-return-no-network', passed: true })
    await page.close()
    const formCase = await open('/?kind=ligues'), f = formCase.page
    await f.getByRole('button', { name: 'Modifier Ligue 01', exact: true }).click()
    await f.getByRole('dialog').waitFor()
    await f.waitForFunction(() => !document.querySelector('button[type=submit]').disabled)
    await f.locator('[role=dialog]').evaluate(async el => { await Promise.all(el.getAnimations().map(a => a.finished)) })
    assert.equal(await f.locator('#territorial-année_creation').inputValue(), '2000')
    assert.equal(await f.locator('#territorial-date_affiliation_ligue').inputValue(), '29/02/2024')
    await f.screenshot({ path: path.join(evidence, 'febaco-ligue-form-desktop.png'), fullPage: true })
    await f.keyboard.press('Escape')
    await f.getByRole('dialog').waitFor({ state: 'hidden' })
    results.push({ case: 'edit-initial-values-side-panel-keyboard-close', passed: true }); await f.close()
    for (const [kind, name, parent] of [['ententes', 'Entente A', 'Ligue 01'], ['clubs', 'Club A', 'Entente A']]) {
      const c = await open('/?kind=' + kind, { width: 390, height: 844 })
      await c.page.getByRole('button', { name: 'Modifier ' + name, exact: true }).click()
      await c.page.getByRole('dialog').waitFor()
      await c.page.waitForFunction(() => !document.querySelector('button[type=submit]').disabled)
      await c.page.getByRole('textbox', { name: /^Rechercher / }).fill(parent)
      const parentId = kind === 'clubs' ? 'id_entente' : 'id_ligue'
      await c.page.locator('#territorial-' + parentId).click()
      await c.page.getByRole('option', { name: parent, exact: true }).click()
      await c.page.locator('[role=dialog]').evaluate(async el => { await Promise.all(el.getAnimations().map(a => a.finished)) })
      assert(await c.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      await c.page.screenshot({ path: path.join(evidence, `febaco-${kind}-form-mobile.png`), fullPage: true })
      await c.page.keyboard.press('Escape'); await c.page.getByRole('dialog').waitFor({ state: 'hidden' })
      results.push({ case: `form-${kind}-initial-parent-search-and-mobile`, passed: true }); await c.page.close()
    }
    const optionMode = { referencesError: true }, optionCase = await open('/?kind=ligues', undefined, optionMode)
    await optionCase.page.getByRole('button', { name: 'Ajouter une ligue', exact: true }).click()
    await optionCase.page.getByRole('button', { name: 'Réessayer les options', exact: true }).waitFor()
    await optionCase.page.locator('#territorial-nom_ligue').fill('Valeur conservée')
    optionMode.referencesError = false
    await optionCase.page.getByRole('button', { name: 'Réessayer les options', exact: true }).click()
    await optionCase.page.waitForFunction(() => !document.querySelector('button[type=submit]').disabled)
    assert.equal(await optionCase.page.locator('#territorial-nom_ligue').inputValue(), 'Valeur conservée')
    results.push({ case: 'options-error-retry-preserves-input', passed: true }); await optionCase.page.close()
    const recovery = { reloadError: true }, c = await open('/?kind=ligues', undefined, recovery)
    await c.page.getByRole('button', { name: 'Ajouter une ligue', exact: true }).click()
    await c.page.locator('#territorial-nom_ligue').fill('Ligue ajoutée')
    await c.page.locator('#territorial-id_province').click(); await c.page.getByRole('option', { name: 'Province test', exact: true }).click()
    await c.page.getByRole('button', { name: 'Enregistrer', exact: true }).click()
    await c.page.getByRole('button', { name: 'Réessayer l’actualisation' }).waitFor()
    recovery.reloadError = false
    await c.page.getByRole('button', { name: 'Réessayer l’actualisation' }).click()
    await c.page.getByRole('dialog').waitFor({ state: 'hidden' })
    assert.equal(recovery.writes, 1)
    results.push({ case: 'confirmed-write-reload-retry-without-second-mutation', passed: true }); await c.page.close()
    for (const mode of [{ error: true }, { empty: true }, { viewer: true }]) {
      const p = await open('/?kind=ligues', { width: 390, height: 844 }, mode)
      if (mode.error) await p.page.getByRole('alert').waitFor()
      if (mode.empty) await p.page.getByText('Aucun élément enregistré.', { exact: true }).first().waitFor()
      if (mode.viewer) { await p.page.getByText('Consultation uniquement').waitFor(); assert.equal(await p.page.getByRole('button', { name: /^Modifier / }).count(), 0) }
      results.push({ case: `state-${Object.keys(mode)[0]}`, passed: true }); await p.page.close()
    }
    const club = await open('/club-detail', { width: 390, height: 844 })
    await club.page.getByRole('heading', { name: 'Club A', exact: true }).waitFor()
    await club.page.getByText('Personne synthétique A', { exact: true }).waitFor()
    assert(!club.calls.some(c => /^\/api\/(coachs|medecins|officiels|arbitres|athletes)$/.test(c.path)))
    await club.page.screenshot({ path: path.join(evidence, 'febaco-club-detail-mobile.png'), fullPage: true })
    results.push({ case: 'club-detail-targeted-load-and-existing-teams', passed: true }); await club.page.close()
    assert.deepEqual(errors, [])
    await fs.writeFile(path.join(evidence, 'results.json'), JSON.stringify({ results, errors, authentication: 'No real session. All API responses simulated, no Google HTTP or business writes.', reference: 'Real FEVOCO components; target compiled global CSS and primary-color aliases, mocked navigation. Not a production FEVOCO session.' }, null, 2))
    console.log(JSON.stringify({ passed: results.length, errors }))
  } finally { if (browser) await browser.close(); await new Promise(resolve => server.close(resolve)) }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
