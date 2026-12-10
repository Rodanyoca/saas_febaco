"use client"
import { useEffect,useMemo,useState } from "react"
import { Button } from "@/components/ui/button"
import { ActorMobileCard } from "@/components/dashboard/actor-mobile-card"
import { actorNameCollator } from "@/lib/actor-presentation"
import { getFilterOptions } from "@/lib/models"
import { Header } from "@/components/dashboard/header"
import { DataTable,type Column } from "@/components/dashboard/data-table"
import { StatusBadge } from "@/components/dashboard/status-badge"
import { ActorEditor,type ActorRecord } from "@/components/dashboard/actor-editor"
import { clearActorListCache, readActorListCache, writeActorListCache } from "@/lib/actor-list-cache"

const columns:Column<ActorRecord>[]=[{key:"id",header:"ID",className:"font-mono"},{key:"nom_complet",header:"Nom complet",className:"font-medium"},{key:"role",header:"Rôle",className:"whitespace-normal break-words",render:item=><span className="block whitespace-normal break-words leading-snug">{item.role || "-"}</span>},{key:"sexe",header:"Sexe"},{key:"telephone",header:"Téléphone"},{key:"statut",header:"Statut",render:item=><StatusBadge status={item.statut}/>}]
const cacheKey="/api/autres"
export default function AutresPage(){
  const [autres,setAutres]=useState<ActorRecord[]>([])
  const [canEdit,setCanEdit]=useState(false),[loading,setLoading]=useState(true),[error,setError]=useState(false),[revision,setRevision]=useState(0)
  useEffect(()=>{const controller=new AbortController();void fetch("/api/auth/me",{signal:controller.signal}).then(r=>r.json()).then(j=>{if(!controller.signal.aborted)setCanEdit(j?.user?.role==="federal"&&j?.user?.typeUser==="ADMIN")}).catch(()=>{});return()=>controller.abort()},[])
  useEffect(()=>{const controller=new AbortController();if(revision>0)clearActorListCache(cacheKey);const cached=revision===0?readActorListCache<ActorRecord[]>(cacheKey):undefined;if(cached){setAutres(cached);setError(false);setLoading(false);return()=>controller.abort()}setLoading(true);setError(false);void(async()=>{try{const r=await fetch("/api/autres",{cache:"no-store",signal:controller.signal}),j=await r.json();if(!r.ok||!Array.isArray(j.autres))throw new Error("Lecture impossible");if(!controller.signal.aborted)setAutres(j.autres)}catch{if(!controller.signal.aborted)setError(true)}finally{if(!controller.signal.aborted)setLoading(false)}})();return()=>controller.abort()},[revision])
  useEffect(()=>{if(!loading&&!error)writeActorListCache(cacheKey,autres)},[autres,loading,error])
  const rows=useMemo(()=>[...autres].sort((a,b)=>actorNameCollator.compare(a.nom_complet,b.nom_complet)),[autres])
  const filters=useMemo(()=>["sexe","statut"].map(key=>({key,label:key==="sexe"?"Sexe":"Statut",options:getFilterOptions(autres,key)})),[autres])
  return <div className="flex flex-col"><Header title="Autres acteurs" subtitle="Identités des autres acteurs FEBACO"/><div className="min-w-0 flex-1 p-4 sm:p-6">
    {loading?<p role="status" className="mb-4 text-sm text-muted-foreground">Chargement des acteurs…</p>:null}
    {error?<div role="alert" className="mb-4 space-y-2 text-sm text-destructive"><p>Lecture temporairement indisponible.</p><Button variant="outline" onClick={()=>setRevision(v=>v+1)}>Réessayer</Button></div>:null}
    <div className="mb-4 flex justify-end"><ActorEditor kind="autres" canEdit={canEdit} onSaved={actor=>setAutres(current=>[actor,...current])}/></div>
    <div hidden={loading||error}><DataTable data={rows} columns={columns} filters={filters} showFilterLabels searchableKeys={["id","nom_complet","role","sexe","telephone","statut"]}
      renderMobileCard={item=><ActorMobileCard kind="autres" actor={{...item,id:item.id,statut:item.statut}} editAction={<ActorEditor kind="autres" canEdit={canEdit} actor={item} iconOnly onSaved={saved=>setAutres(current=>current.map(row=>row.id===saved.id?saved:row))}/>}/>}
      renderActions={item=><ActorEditor kind="autres" canEdit={canEdit} actor={item} iconOnly onSaved={saved=>setAutres(current=>current.map(row=>row.id===saved.id?saved:row))}/>}
      idKey="id" searchPlaceholder="Rechercher un autre acteur…" detailHref={item=>`/dashboard/autres/${encodeURIComponent(item.id)}`}/></div></div></div>
}
