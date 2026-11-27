import { protectedRoute } from "@/lib/auth/guard"
import { NextResponse } from "next/server"
import { getSessionUser } from "@/lib/auth-session"
import { readSheetRowsBatch } from "@/lib/google-sheets"
import { actorReferenceSheets } from "@/lib/actor-reference-sheets"

async function GETHandler(request: Request){
  if(!await getSessionUser())return NextResponse.json({error:"Non authentifié."},{status:401})
  const names=actorReferenceSheets(new URL(request.url).searchParams.get("kind") ?? undefined)
  if(!names)return NextResponse.json({error:"Type d’acteur invalide."},{status:400})
  try{
    const loaded=await readSheetRowsBatch({block:"referentiel",sheets:names})
    const entries=names.map(sheet=>{const rows=loaded[sheet]||[];return [sheet,rows.map(row=>{const keys=Object.keys(row),idKey=keys.find(k=>k.startsWith("id_")),labelKey=keys.find(k=>k.startsWith("nom_"));return {id:idKey?row[idKey]:"",label:labelKey?row[labelKey]:""}}).filter(x=>x.id)] as const})
    return NextResponse.json({referentiels:Object.fromEntries(entries)})
  }catch{return NextResponse.json({error:"Référentiels indisponibles."},{status:503})}
}

export const GET = protectedRoute(GETHandler)
