"use client"
import { useCallback, useEffect, useRef, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { Camera, CircleHelp, ShieldCheck, ShieldX } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { AvatarUploadModal } from "@/components/dashboard/avatar-upload-modal"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Header } from "@/components/dashboard/header"
import { StatusBadge } from "@/components/dashboard/status-badge"
import { ActorEditor } from "@/components/dashboard/actor-editor"
import { AthleteLicenceAction } from "@/components/dashboard/athlete-licence-action"
import { AffiliationsPanel } from "@/components/dashboard/affiliations-panel"
import { DataTable, type Column } from "@/components/dashboard/data-table"
import { TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ActorDetailTabs as Tabs, ActorDetailTabsContent as TabsContent } from "@/components/dashboard/actor-detail-tabs"
import { actorAge } from "@/lib/actor-presentation"
import { clearActorListCache } from "@/lib/actor-list-cache"
import { formatDateForDisplay } from "@/lib/compact-date"
import { athleteAffiliationSummary, athleteSex, kinshasaDay, lifetimeLicenceNumber, type AffiliationSnapshot } from "@/lib/athlete-profile-presentation"
import type { Athlete, AthleteLicence } from "@/lib/models"

const shown = (value: unknown, fallback = "Non renseigné") => String(value ?? "").trim() || fallback
function initials(name: string) { const parts = name.trim().split(/\s+/); return `${parts[0]?.[0] || ""}${parts.length > 1 ? parts.at(-1)?.[0] || "" : ""}`.toUpperCase() || "AT" }
const licenceColumns: Column<AthleteLicence>[] = [
  {key:"saison",header:"Saison"},
  {key:"numero",header:"Numéro",className:"font-mono"},
  {key:"structure",header:"Structure"},
  {key:"dateDelivrance",header:"Délivrée le",render:row=>row.dateDelivrance ? formatDateForDisplay(row.dateDelivrance) : "Non renseigné"},
  {key:"statut",header:"Statut enregistré",render:row=><StatusBadge status={row.statut} className="border-border bg-muted/40 text-muted-foreground"/>},
  {key:"validity",header:"Validité actuelle",render:row=>{
    const known = typeof row.valid === "boolean"
    const Icon = !known ? CircleHelp : row.valid ? ShieldCheck : ShieldX
    return <div className="min-w-0 space-y-1">
      <span className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-semibold ${!known ? "border-border text-muted-foreground" : row.valid ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-300" : "border-amber-400/25 bg-amber-400/10 text-amber-300"}`}>
        <Icon aria-hidden="true" className="size-3.5 shrink-0"/>{!known ? "À vérifier" : row.valid ? "Valide" : "Non valide"}
      </span>
      {!known || !row.valid ? <p className="max-w-48 text-xs leading-snug text-muted-foreground">{!known ? "Validité non renseignée" : row.validity === "Non active" ? "Statut de licence non actif" : row.validity || "Conditions de validité non remplies"}</p> : null}
    </div>
  }},
]

export default function AthleteDetailPage() {
  const params = useParams(), router = useRouter(), rawId = params?.id, athleteId = Array.isArray(rawId) ? rawId[0] : rawId || ""
  const [athlete,setAthlete] = useState<Athlete | null>(null), [loading,setLoading] = useState(true), [error,setError] = useState(false), [revision,setRevision] = useState(0)
  const [canEdit,setCanEdit] = useState(false), [photoOpen,setPhotoOpen] = useState(false)
  const [licences,setLicences] = useState<AthleteLicence[]>([]), [licencesLoading,setLicencesLoading] = useState(true), [licencesError,setLicencesError] = useState(false), [licencesRevision,setLicencesRevision] = useState(0)
  const [affiliations,setAffiliations] = useState<AffiliationSnapshot>({items:[],status:"loading"})
  const previousAffiliations = useRef<string | null>(null)
  const readAffiliations = useCallback((snapshot: AffiliationSnapshot) => {
    setAffiliations(snapshot)
    if (snapshot.status !== "ready") return
    const signature = JSON.stringify(snapshot.items.map(row=>[row.id,row.id_statut_affiliation,row.date_debut,row.date_fin]).sort((a,b)=>String(a[0]).localeCompare(String(b[0]))))
    if (previousAffiliations.current !== null && previousAffiliations.current !== signature) setLicencesRevision(value=>value+1)
    previousAffiliations.current = signature
  },[])
  useEffect(() => {
    const controller = new AbortController()
    setLoading(true); setError(false); setAthlete(null); setAffiliations({items:[],status:"loading"}); previousAffiliations.current = null
    void fetch(`/api/athletes?id=${encodeURIComponent(athleteId)}`,{cache:"no-store",signal:controller.signal}).then(async response => {
      const payload = await response.json()
      if (!response.ok || !Array.isArray(payload.athletes)) throw Error("LECTURE_INDISPONIBLE")
      if (!controller.signal.aborted) setAthlete(payload.athletes.find((row:Athlete) => row.id === athleteId) || null)
    }).catch(() => { if (!controller.signal.aborted) setError(true) }).finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  },[athleteId,revision])
  useEffect(() => {
    const controller = new AbortController()
    void fetch("/api/auth/me",{signal:controller.signal}).then(response=>response.json()).then(payload=>{if(!controller.signal.aborted)setCanEdit(payload.user?.role === "federal" && payload.user?.typeUser === "ADMIN")}).catch(()=>{if(!controller.signal.aborted)setCanEdit(false)})
    return () => controller.abort()
  },[])
  useEffect(() => {
    if (!athlete?.id) return
    const controller = new AbortController()
    setLicencesLoading(true); setLicencesError(false); setLicences([])
    void fetch(`/api/athlete-licences?athleteId=${encodeURIComponent(athlete.id)}`,{cache:"no-store",signal:controller.signal}).then(async response=>{
      const payload = await response.json()
      if (!response.ok || !Array.isArray(payload.licences)) throw Error("LICENCES_INDISPONIBLES")
      if (!controller.signal.aborted) setLicences(payload.licences.filter((row:AthleteLicence)=>row.athleteId === athlete.id))
    }).catch(()=>{if(!controller.signal.aborted)setLicencesError(true)}).finally(()=>{if(!controller.signal.aborted)setLicencesLoading(false)})
    return () => controller.abort()
  },[athlete?.id,licencesRevision])
  if (error) return <><Header title="Fiche indisponible"/><main role="alert" className="space-y-4 p-6"><p>La fiche n’a pas pu être chargée.</p><Button variant="outline" onClick={()=>router.back()}>Retour à la liste</Button><Button onClick={()=>setRevision(value=>value+1)}>Réessayer</Button></main></>
  if (loading) return <><Header title="Chargement…"/><p role="status" className="p-6 text-muted-foreground">Chargement de la fiche athlète…</p></>
  if (!athlete) return <><Header title="Athlète non trouvé"/><main className="space-y-4 p-6"><p>La fiche est introuvable ou hors de votre périmètre.</p><Button onClick={()=>router.back()}>Retour à la liste</Button></main></>
  const name = athlete.nomComplet || `${athlete.prenom || ""} ${athlete.nom || ""}`.trim(), age = actorAge(athlete.dateNaissance), summary = athleteAffiliationSummary(affiliations,kinshasaDay())
  const number = licencesLoading ? "Chargement…" : licencesError ? "Indisponible" : lifetimeLicenceNumber(licences,athlete.id)
  const groups: [string,string][][] = [
    [["Nom complet",shown(name)],["Sexe",athleteSex(athlete.sexe)],["Date de naissance",athlete.dateNaissance ? formatDateForDisplay(athlete.dateNaissance) : "Non renseignée"],["Lieu de naissance",shown(athlete.lieuNaissance)],["Nationalité",shown(athlete.nationalite)],["Âge",age === null ? "Non renseigné" : `${age} ans`],["Catégorie d’âge",shown(athlete.categorie)]],
    [["Téléphone",shown(athlete.telephone)],["E-mail",shown(athlete.email)],["Adresse",shown(athlete.adresse)]],
    [["ID athlète",athlete.id],["ID national",shown(athlete.idNational)],["ID FIBA",shown(athlete.idFiba)]],
    [["Observations",shown(athlete.observations || athlete.observation)]],
  ]
  return <div className="flex min-w-0 flex-col"><Header title="Fiche Athlète"/><main className="min-w-0 space-y-3 p-4 sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-3"><Button variant="outline" onClick={()=>router.back()}>Retour à la liste</Button><div className="flex flex-wrap items-center gap-2">{canEdit ? <Button variant="outline" size="sm" onClick={()=>setPhotoOpen(true)}><Camera/>Ajouter la photo</Button> : null}<ActorEditor kind="athletes" buttonLabel="Modifier l’athlète" actor={athlete as unknown as Record<string,string>} canEdit={canEdit} onSaved={saved=>setAthlete(saved as unknown as Athlete)}/></div></div>
    <Card className="border-border/70" data-testid="athlete-summary"><CardContent className="p-3"><div className="flex flex-col gap-3 lg:flex-row lg:items-center"><div className="flex min-w-0 flex-1 items-center gap-4"><Avatar className="size-12 shrink-0"><AvatarImage src={athlete.avatarUrl || undefined} alt={name}/><AvatarFallback>{initials(name)}</AvatarFallback></Avatar><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h2 className="break-words text-xl font-bold uppercase">{name}</h2><StatusBadge status={athlete.statut}/></div><p className="break-all font-mono text-xs text-muted-foreground">{athlete.id}</p></div></div><dl className="grid gap-x-4 gap-y-2 sm:grid-cols-3 lg:min-w-[48%]">{[["Club actuel",summary.club],["Numéro de licence",number],["Première affiliation",summary.first]].map(([label,value])=><div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="break-words font-medium">{value}</dd></div>)}</dl></div></CardContent></Card>
    <Tabs key={athlete.id} defaultValue="general" initialVisited={["affiliation"]} className="gap-4">
      <TabsList className="grid h-auto w-full grid-cols-3">
        <TabsTrigger value="general">Général</TabsTrigger>
        <TabsTrigger value="affiliation">Affiliations</TabsTrigger>
        <TabsTrigger value="licences">Licences</TabsTrigger>
      </TabsList>
      <TabsContent value="general" className="space-y-3">
        {groups.map((group,index)=><dl key={index} className="grid gap-x-6 gap-y-0.5 sm:grid-cols-2 xl:grid-cols-3">{group.map(([label,value])=><div key={label} className="grid min-w-0 grid-cols-[7.5rem_minmax(0,1fr)] items-baseline gap-2 border-b border-border/40 py-1 text-sm"><dt className="text-muted-foreground">{label}</dt><dd className={`min-w-0 break-words font-medium ${label.startsWith("ID ") ? "font-mono" : ""}`}>{value}</dd></div>)}</dl>)}
      </TabsContent>
      <TabsContent value="affiliation">
        <section className="space-y-2" aria-labelledby="athlete-affiliations"><h2 id="athlete-affiliations" className="text-sm font-semibold">Historique des affiliations</h2><AffiliationsPanel key={athlete.id} kind="athlete" actorId={athlete.id} canEdit={canEdit} deferReferences onRead={readAffiliations}/></section>
      </TabsContent>
      <TabsContent value="licences">
        <section className="space-y-2" aria-labelledby="athlete-licences"><div className="flex flex-wrap items-center justify-between gap-2"><h2 id="athlete-licences" className="text-sm font-semibold">Historique des licences</h2>{canEdit?<AthleteLicenceAction key={athlete.id} athleteId={athlete.id} name={name} onSaved={()=>{clearActorListCache("/api/athletes?view=table");setLicencesRevision(value=>value+1)}}/>:null}</div>{licencesLoading ? <p role="status" className="text-sm text-muted-foreground">Chargement des licences…</p> : licencesError ? <div role="alert" className="space-y-2 text-sm"><p>Historique temporairement indisponible.</p><Button variant="outline" onClick={()=>setLicencesRevision(value=>value+1)}>Réessayer les licences</Button></div> : licences.length ? <DataTable data={licences} columns={licenceColumns} renderMobileCard={row=><dl className="space-y-3 rounded-lg border border-border/70 bg-card p-4">{licenceColumns.map(column=><div key={String(column.key)} className="grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] items-start gap-3"><dt className="text-xs text-muted-foreground">{column.header}</dt><dd className="min-w-0 break-words text-sm font-medium">{column.render ? column.render(row) : String(row[column.key as keyof AthleteLicence] ?? "—")}</dd></div>)}</dl>} idKey="id" searchPlaceholder="Rechercher une licence…"/> : <p className="text-sm text-muted-foreground">Aucune licence enregistrée.</p>}</section>
      </TabsContent>
    </Tabs>
    {canEdit ? <AvatarUploadModal open={photoOpen} onOpenChange={setPhotoOpen} title="Ajouter la photo" description="Vérifie les informations avant de confirmer la photo." currentImageUrl={athlete.avatarUrl || null} fallbackText={initials(name)} verificationFields={[{label:"Nom",value:name},{label:"Sexe",value:athleteSex(athlete.sexe)}]} dateNaissanceForAge={athlete.dateNaissance} onConfirm={url=>setAthlete(current=>current ? {...current,avatarUrl:url} : null)} onConfirmFile={async file=>{
      const form = new FormData(); form.append("file",file); form.append("entityType","athlete"); form.append("entityId",athlete.id)
      const response = await fetch("/api/upload/avatar",{method:"POST",body:form}), payload = await response.json()
      if(!response.ok || !payload.avatarUrl)throw Error("La photo n’a pas pu être enregistrée.")
      setAthlete(current=>current ? {...current,avatarUrl:payload.avatarUrl} : null); return payload.avatarUrl
    }}/> : null}
  </main></div>
}
