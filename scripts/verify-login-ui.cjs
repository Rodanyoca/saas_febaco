/* Local UI recipe: real login components, simulated authentication only. */
const fs = require('node:fs/promises')
const path = require('node:path')
const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const root = path.resolve(__dirname, '..')
const reference = path.resolve(root, '../fevoco-managment')
const { webpack } = require('next/dist/compiled/webpack/webpack')
// Reuse the browser tooling already installed in the read-only reference.
const { chromium } = require(path.join(reference, 'node_modules/@playwright/test'))
const out = path.join(root, '.next/cache/login-ui')
const evidence = path.join(root, 'docs/reprise-febaco-2026-11-24/connexion-preuves')

async function bundle(name, sourceRoot, component) {
  const dir = path.join(out, name)
  await fs.mkdir(dir, { recursive: true })
  await fs.writeFile(path.join(dir, 'loader.cjs'), `const ts=require(${JSON.stringify(require.resolve('typescript'))});module.exports=function(s){return ts.transpileModule(s,{fileName:this.resourcePath,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText}`)
  await fs.writeFile(path.join(dir, 'css.cjs'), `module.exports=function(s){const names=[...s.matchAll(/\\.([a-zA-Z_][\\w-]*)/g)].map(m=>m[1]);return 'module.exports='+JSON.stringify(Object.fromEntries(names.map(n=>[n,n])))};`)
  await fs.writeFile(path.join(dir, 'image.tsx'), `import React from 'react';export default function Image({fill,priority,unoptimized,sizes,...p}:any){return <img {...p} style={fill?{position:'absolute',inset:0,width:'100%',height:'100%',...p.style}:p.style}/>}`)
  await fs.writeFile(path.join(dir, 'link.tsx'), `import React from 'react';export default function Link(p:any){return <a {...p}/>}`)
  await fs.writeFile(path.join(dir, 'navigation.ts'), `export const useRouter=()=>({push:(path:string)=>{window.__destination=path}});export const useSearchParams=()=>new URLSearchParams(location.search);`)
  await fs.writeFile(path.join(dir, 'entry.tsx'), `import React from 'react';import{createRoot}from'react-dom/client';import Login from ${JSON.stringify(component.replaceAll('\\', '/'))};createRoot(document.getElementById('root')!).render(<Login/>);`)
  await new Promise((resolve, reject) => {
    const compiler = webpack({ mode: 'development', devtool: false, entry: path.join(dir, 'entry.tsx'), output: { path: dir, filename: 'bundle.js' }, resolve: { alias: { '@': sourceRoot, 'react': path.join(root, 'node_modules/react'), 'react-dom': path.join(root, 'node_modules/react-dom'), 'next/image': path.join(dir, 'image.tsx'), 'next/link': path.join(dir, 'link.tsx'), 'next/navigation': path.join(dir, 'navigation.ts') }, extensions: ['.tsx', '.ts', '.js'] }, module: { rules: [{ test: /\.tsx?$/, use: path.join(dir, 'loader.cjs') }, { test: /\.css$/, use: path.join(dir, 'css.cjs') }] } })
    compiler.run((error, stats) => compiler.close(() => error || stats.hasErrors() ? reject(error || new Error(stats.toString({ all: false, errors: true }))) : resolve()))
  })
  return { js: await fs.readFile(path.join(dir, 'bundle.js'), 'utf8'), css: await fs.readFile(path.join(sourceRoot, 'app/login/login.module.css'), 'utf8') }
}

async function main() {
  await fs.mkdir(evidence, { recursive: true })
  // Compilation completes before starting the only Next server and browser.
  const fixtures = {
    reference: await bundle('reference', reference, path.join(reference, 'app/login/page.tsx')),
    target: await bundle('target', root, path.join(root, 'app/login/login-client.tsx')),
  }
  const cssFiles = (await fs.readdir(path.join(root, '.next/static'), {recursive:true})).filter(n => n.endsWith('.css'))
  const baseCss = (await Promise.all(cssFiles.map(n => fs.readFile(path.join(root, '.next/static', n), 'utf8')))).join('\n')
  const font = (await fs.readFile(path.join(root, 'app/login/fonts/geist-latin.woff2'))).toString('base64')
  const port = 3187, origin = `http://127.0.0.1:${port}`
  let serverOutput = ''
  const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', String(port)], { cwd: root, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] })
  server.stdout.on('data', b => { serverOutput += b.toString() })
  server.stderr.on('data', b => { serverOutput += b.toString() })
  let browser
  const results = [], errors = [], forbidden = []
  try {
    let ready = false
    for (let attempt = 0; attempt < 40; attempt++) {
      try { const r = await fetch(`${origin}/login`); if (r.ok) { ready = true; break } } catch {}
      await new Promise(resolve => setTimeout(resolve, 250))
    }
    assert(ready, 'Next server did not become ready')
    browser = await chromium.launch({ headless: true })
    async function open(viewport, fixture) {
      const page = await browser.newPage({ viewport, reducedMotion: 'reduce' })
      page.on('pageerror', e => { errors.push(e.message); console.error('Browser:', e.message) })
      await page.route('**/*', async route => {
        const url = new URL(route.request().url())
        if (url.origin !== origin) return route.abort()
        if (url.pathname === '/logo-fevoco.png') return route.fulfill({ contentType: 'image/png', body: await fs.readFile(path.join(reference, 'public/logo-fevoco.png')) })
        if (url.pathname.startsWith('/__fixture/')) {
          const f = fixtures[url.pathname.split('/')[2]]
          return route.fulfill({ contentType: 'text/html', body: `<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${baseCss}\n@font-face{font-family:LoginFixture;src:url(data:font/woff2;base64,${font})}body{--font-geist-sans:LoginFixture;font-family:LoginFixture,sans-serif}${f.css}</style></head><body><div id="root"></div><script>window.process={env:{NODE_ENV:'development'},browser:true}</script><script>${f.js.replaceAll('</script', '<\\/script')}</script></body></html>` })
        }
        if (url.pathname.startsWith('/api/')) { forbidden.push(url.pathname); return route.abort() }
        return route.continue()
      })
      await page.goto(`${origin}${fixture ? '/__fixture/' + fixture : '/login'}`)
      await page.getByRole('heading', { name: 'Espace institutionnel' }).waitFor()
      await page.evaluate(() => document.fonts.ready)
      return page
    }
    for (const [name, viewport] of [['desktop', { width: 1440, height: 1000 }], ['tablet', { width: 768, height: 1024 }], ['mobile', { width: 390, height: 844 }], ['small-mobile', { width: 320, height: 568 }], ['short-desktop', { width: 1024, height: 600 }]]) {
      const page = await open(viewport)
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name}: horizontal overflow`)
      assert.equal(await page.getByRole('link').count(), 2)
      assert(!/volleyball|fevoco/i.test(await page.locator('body').innerText()))
      await page.waitForFunction(() => [...document.images].filter(img => img.getBoundingClientRect().width > 0).every(img => img.complete && img.naturalWidth > 0))
      const targetMetrics = await page.locator('form').boundingBox()
      await page.screenshot({ path: path.join(evidence, `febaco-${name}.png`), fullPage: true })
      await page.close()
      if (name === 'desktop' || name === 'mobile') {
        const ref = await open(viewport, 'reference')
        const refMetrics = await ref.locator('form').boundingBox()
        assert(Math.abs(targetMetrics.width - refMetrics.width) < 2, `${name}: form width differs`)
        await ref.screenshot({ path: path.join(evidence, `fevoco-reference-${name}.png`), fullPage: true })
        await ref.close()
      }
      results.push({ case: `layout-${name}`, passed: true })
    }
    const page = await open({ width: 390, height: 844 })
    await page.keyboard.press('Tab')
    assert.equal(await page.locator(':focus').getAttribute('id'), 'email')
    assert(await page.locator('#email').evaluate(el => getComputedStyle(el).boxShadow !== 'none'))
    await page.keyboard.press('Tab')
    assert.equal(await page.locator(':focus').getAttribute('id'), 'password')
    await page.keyboard.press('Tab')
    assert.equal(await page.locator(':focus').getAttribute('aria-label'), 'Afficher le mot de passe')
    await page.keyboard.press('Enter')
    assert.equal(await page.locator('#password').getAttribute('type'), 'text')
    await page.keyboard.press('Enter')
    assert.equal(await page.locator('#password').getAttribute('type'), 'password')
    await page.keyboard.press('Tab')
    assert.equal(await page.locator(':focus').innerText(), 'Se connecter')
    await page.keyboard.press('Enter')
    assert.equal(await page.locator('#email').evaluate(el => el.validity.valueMissing), true)
    results.push({ case: 'keyboard-focus-password-native-validation', passed: true })
    let submissions = 0, release
    let scenario = 'pending'
    await page.route('**/api/auth/login', async route => {
      submissions++
      assert.equal(route.request().method(), 'POST')
      assert.deepEqual(Object.keys(route.request().postDataJSON()).sort(), ['email', 'password'])
      if (scenario === 'pending') await new Promise(resolve => { release = resolve })
      if (scenario === 'network') return route.abort()
      const status = scenario === 'pending' ? 401 : Number(scenario)
      return route.fulfill({ status, json: { error: 'DO_NOT_EXPOSE_INTERNAL_DETAILS' } })
    })
    await page.locator('#email').fill('verification@example.invalid')
    await page.locator('#password').fill('synthetic-password-only')
    const before = await page.locator('form').boundingBox()
    await page.locator('#password').press('Enter')
    await page.getByRole('button', { name: 'Connexion en cours…' }).waitFor()
    await page.locator('form').evaluate(form => { form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })) })
    assert.equal(submissions, 1)
    assert(await page.locator('#email').isDisabled())
    assert.deepEqual(await page.locator('form').boundingBox(), before)
    release()
    await page.locator('#login-error').waitFor()
    assert(!(await page.locator('#login-error').innerText()).includes('DO_NOT_EXPOSE'))
    assert.equal(await page.locator('#email').getAttribute('aria-describedby'), 'login-error')
    await page.screenshot({ path: path.join(evidence, 'febaco-error-mobile.png'), fullPage: true })
    for (const s of ['400', '503', 'network']) {
      scenario = s
      await page.getByRole('button', { name: 'Se connecter' }).click()
      await page.getByRole('button', { name: 'Se connecter' }).waitFor()
      assert(await page.locator('#login-error').isVisible())
      assert(!(await page.locator('#login-error').innerText()).includes('DO_NOT_EXPOSE'))
    }
    results.push({ case: 'enter-double-submit-loading-and-simulated-errors', passed: true, simulatedRequests: submissions })
    await page.close()
    // The real component is isolated only for checking redirect state and router arguments.
    for (const [name, query, redirectTo, expected] of [
      ['activation', '?next=/dashboard/athletes', '/activation', '/activation'],
      ['safe-next', '?next=/dashboard/athletes', '/dashboard', '/dashboard/athletes'],
      ['external-next', '?next=//outside.invalid', '/mon-compte', '/mon-compte'],
      ['untrusted-response', '', 'https://outside.invalid', '/dashboard'],
    ]) {
      const p = await open({ width: 1440, height: 1000 }, 'target')
      if (query) await p.goto(`${origin}/__fixture/target${query}`)
      await p.route('**/api/auth/login', route => route.fulfill({ json: { ok: true, redirectTo } }))
      await p.locator('#email').fill('verification@example.invalid')
      await p.locator('#password').fill('synthetic-password-only')
      await p.locator('#password').press('Enter')
      await p.getByRole('button', { name: 'Redirection en cours…' }).waitFor({ timeout: 8000 }).catch(async error => {
        console.error('Redirect fixture:', name, await p.locator('form').innerText(), await p.evaluate(() => window.__destination))
        throw error
      })
      assert.equal(await p.evaluate(() => window.__destination), expected)
      assert(await p.getByRole('button', { name: 'Redirection en cours…' }).isDisabled())
      if (name === 'activation') await p.screenshot({ path: path.join(evidence, 'febaco-redirect-simulated.png'), fullPage: true })
      results.push({ case: `simulated-redirect-${name}`, passed: true })
      await p.close()
    }
    for (const url of ['/confidentialite', '/conditions-utilisation']) assert.equal((await fetch(origin + url)).status, 200)
    assert.deepEqual(forbidden, [])
    assert.deepEqual(errors, [])
    await fs.writeFile(path.join(evidence, 'results.json'), JSON.stringify({ date: '2026-11-24', referenceSha: '2c437e30b21faf793f018b1084b1eaf644e9341f', results, errors, unexpectedApiRequests: forbidden, authentication: 'All POST responses intercepted. No real account/session or Google calls. Redirects use real component with mocked router. Reference is isolated real component with image/link shims and target global base CSS.' }, null, 2))
    console.log(JSON.stringify({ passed: results.length, errors, evidence: path.relative(root, evidence) }))
  } finally {
    if (browser) await browser.close()
    server.kill()
    await new Promise(resolve => { if (server.exitCode !== null) resolve(); else { server.once('exit', resolve); setTimeout(resolve, 5000) } })
  }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
