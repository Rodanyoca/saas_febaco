"use client"

import { Analytics } from "@vercel/analytics/next"
import { usePathname } from "next/navigation"

function isLegalPath(path:string) {
  return ["/confidentialite","/conditions-utilisation"].includes(path.replace(/\/+$/,""))
}

export function SiteAnalytics() {
  const pathname=usePathname()
  if(!pathname || isLegalPath(pathname)) return null
  return <Analytics beforeSend={event=>{
    // Also suppress a queued event if navigation has already reached a legal page.
    try { return isLegalPath(new URL(event.url).pathname) ? null : event }
    catch { return null }
  }}/>
}
