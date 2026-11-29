import test from "node:test"
import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { resolve } from "node:path"
import { createRequire } from "node:module"
import { build } from "esbuild"
import { NextRequest } from "next/server"
import { createElement, type ReactNode } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { privacyDocument, termsDocument, legalContact, legalDraftDate } from "../lib/legal-content"

test("textes publics : identité, contact validé, conservation et absence de détails internes",()=>{
  const text=JSON.stringify([privacyDocument,termsDocument])
  assert.equal(legalContact,"contact@febaco.cd");assert.equal(legalDraftDate,"2026-11-29")
  assert.ok(text.includes("Fédération de Basketball du Congo"));assert.ok(text.includes("DS Concept"))
  assert.match(text,/quatre ans/);assert.match(text,/ne signifie pas que le système exécute déjà une suppression automatique/)
  assert.doesNotMatch(text,/Google|Vercel|Next\.js|PostgreSQL|Supabase|localStorage|sessionStorage|\/api\/|FEVOCO|volleyball/i)
  assert.match(text,/Le livrable remis à la Fédération de Basketball du Congo demeure son bien/)
  assert.match(text,/ne sont pas vendus dans la prestation/)
  assert.match(text,/n’entraîne pas, par elle-même, l’expiration du droit d’utilisation/)
  assert.match(text,/ne vaut pas automatiquement acceptation sans réserve/)
  for(const doc of [privacyDocument,termsDocument])assert.equal(new Set(doc.sections.map(s=>s.id)).size,doc.sections.length)
})

test("les deux pages et leurs liens login utilisent le rendu statique, sans service métier",async()=>{
  const login=await readFile("app/login/login-client.tsx","utf8")
  for(const route of ["confidentialite","conditions-utilisation"]){
    assert.ok(login.includes(`href="/${route}"`))
    const page=await readFile(`app/${route}/page.tsx`,"utf8")
    assert.match(page,/LegalPage/);assert.doesNotMatch(page,/fetch\(|getSession|protectedPage|readSheet|google|users\/data/)
  }
  const layout=await readFile("app/layout.tsx","utf8")
  assert.match(layout,/<SiteAnalytics\s*\/>/)
  const common=await readFile("components/legal/legal-page.tsx","utf8")
  assert.match(common,/prefetch=\{false\}/);assert.match(common,/mailto:/)
})

test("proxy réel : GET/HEAD juridiques sans session, droits ou source ; cookie invalide ignoré",async()=>{
  const state={calls:0}
  Object.assign(globalThis,{__legalAccessState:state})
  const blocked="function blocked(){globalThis.__legalAccessState.calls++;throw Error('Business source unavailable')}"
  const virtual:Record<string,string>={
    "@/lib/auth/session-resolution":blocked+";export const resolveSession=blocked",
    "@/lib/auth/config":blocked+";export const sessionSecret=blocked",
    "@/lib/users/data":blocked+";export const getUserById=blocked,getAuthorizationsForUser=blocked",
    "@/lib/auth/authorization":blocked+";export const authorize=blocked",
    "@/lib/auth/route-policy":blocked+";export const routePolicy=blocked",
    "@/lib/module-availability":blocked+";export const getUnavailableModule=blocked",
  }
  try{
    const compiled=await build({stdin:{contents:'export {proxy} from "./proxy"',resolveDir:process.cwd(),loader:"ts"},bundle:true,write:false,platform:"node",format:"cjs",packages:"external",plugins:[{name:"legal-closed-sources",setup(b){b.onResolve({filter:/.*/},a=>a.path in virtual?{path:a.path,namespace:"fixture"}:undefined);b.onLoad({filter:/.*/,namespace:"fixture"},a=>({contents:virtual[a.path],loader:"js",resolveDir:process.cwd()}))}}]})
    const module={exports:{} as {proxy:(r:NextRequest)=>Promise<Response>}}
    new Function("require","module","exports",compiled.outputFiles[0].text)(createRequire(resolve("package.json")),module,module.exports)
    for(const route of ["confidentialite","conditions-utilisation"])for(const method of ["GET","HEAD"])for(const cookie of ["","febaco_session=invalid"]){
      const response=await module.exports.proxy(new NextRequest(`https://local.invalid/${route}`,{method,headers:{cookie}}))
      assert.equal(response.status,200);assert.equal(response.headers.get("location"),null)
      assert.equal(response.headers.get("x-middleware-next"),"1")
    }
    const privateResponse=await module.exports.proxy(new NextRequest("https://local.invalid/dashboard/licences"))
    assert.equal(privateResponse.status,307);assert.match(privateResponse.headers.get("location")||"",/\/login$/)
    const post=await module.exports.proxy(new NextRequest("https://local.invalid/confidentialite",{method:"POST",headers:{origin:"https://local.invalid"}}))
    assert.notEqual(post.status,200)
    assert.equal(state.calls,0,"Les sources de droits et de session ne doivent pas être consultées")
  }finally{delete (globalThis as {__legalAccessState?:unknown}).__legalAccessState}
})

test("mesure de consultation : aucun montage juridique et rejet des événements visant ces pages",async()=>{
  type Event={type:"pageview";url:string}
  const state={path:null as string|null,props:null as {beforeSend:(e:Event)=>Event|null}|null}
  Object.assign(globalThis,{__legalAnalyticsState:state})
  const virtual:Record<string,string>={
    "next/navigation":"export function usePathname(){return globalThis.__legalAnalyticsState.path}",
    "@vercel/analytics/next":"import React from 'react';export function Analytics(props){globalThis.__legalAnalyticsState.props=props;return React.createElement('span',{'data-fixture':'analytics'})}",
  }
  try{
    const compiled=await build({stdin:{contents:'export {SiteAnalytics} from "./components/site-analytics"',resolveDir:process.cwd(),loader:"tsx"},bundle:true,write:false,platform:"node",format:"cjs",packages:"external",plugins:[{name:"analytics-boundary",setup(b){b.onResolve({filter:/.*/},a=>a.path in virtual?{path:a.path,namespace:"fixture"}:undefined);b.onLoad({filter:/.*/,namespace:"fixture"},a=>({contents:virtual[a.path],loader:"js",resolveDir:process.cwd()}))}}]})
    const module={exports:{} as {SiteAnalytics:()=>ReactNode}}
    new Function("require","module","exports",compiled.outputFiles[0].text)(createRequire(resolve("package.json")),module,module.exports)
    for(const pathname of [null,"/confidentialite","/conditions-utilisation","/confidentialite/"]){state.path=pathname;state.props=null;assert.equal(renderToStaticMarkup(createElement(module.exports.SiteAnalytics)),"");assert.equal(state.props,null)}
    state.path="/login";renderToStaticMarkup(createElement(module.exports.SiteAnalytics))
    const beforeSend=state.props?.beforeSend
    assert.ok(beforeSend)
    assert.equal(beforeSend({type:"pageview",url:"https://local.invalid/confidentialite?from=login"}),null)
    assert.equal(beforeSend({type:"pageview",url:"https://local.invalid/conditions-utilisation"}),null)
    const event:Event={type:"pageview",url:"https://local.invalid/dashboard"}
    assert.deepEqual(beforeSend(event),event)
  }finally{delete (globalThis as {__legalAnalyticsState?:unknown}).__legalAnalyticsState}
})
