"use client"

import { useEffect, useMemo, useState } from "react"
import { RefreshCw } from "lucide-react"
import { LicenceKpis } from "@/components/dashboard/licence-kpis"
import { licenceKpiTotals } from "@/lib/licence-kpi"
import { Header } from "@/components/dashboard/header"
import { DataTable, type Column } from "@/components/dashboard/data-table"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

type Club = { id:string; label:string; ligueId:string; ligueLabel:string; ententeId:string; ententeLabel:string }
type Counts = { total:number; hommes:number; femmes:number; actives:number; nonActives:number }
type Payload = { unresolved?:number; clubs:Club[]; seasons:{id:string;label:string}[]; summary:(Counts&{clubId:string;seasonId:string})[]; kpiSeasons:(Counts&{seasonId:string})[] }
type Row = Club & Counts
const columns:Column<Row>[] = [{key:"label",header:"Club"},{key:"total",header:"Total"},{key:"hommes",header:"Hommes"},{key:"femmes",header:"Femmes"},{key:"actives",header:"Actives"},{key:"nonActives",header:"Non actives"}]

export default function LicencesPage() {
  const [data,setData] = useState<Payload|null>(null)
  const [loading,setLoading] = useState(true), [error,setError] = useState(false), [revision,setRevision] = useState(0)
  const [season,setSeason] = useState(""), [ligue,setLigue] = useState(""), [entente,setEntente] = useState(""), [club,setClub] = useState("")
  useEffect(() => {
    const controller = new AbortController()
    setLoading(true); setError(false)
    void fetch("/api/licences?view=summary", {cache:"no-store",signal:controller.signal}).then(async response => {
      const payload = await response.json()
      if (!response.ok || !Array.isArray(payload.clubs) || !Array.isArray(payload.summary) || !Array.isArray(payload.seasons) || !Array.isArray(payload.kpiSeasons)) throw Error()
      if (!controller.signal.aborted) setData(payload)
    }).catch(() => {if (!controller.signal.aborted) setError(true)}).finally(() => {if (!controller.signal.aborted) setLoading(false)})
    return () => controller.abort()
  }, [revision])
  const totals = useMemo(() => licenceKpiTotals(data?.kpiSeasons || [],season), [data,season])
  const rows = useMemo(() => {
    if (!data) return []
    const counts = new Map<string,Counts>()
    for (const item of data.summary) {
      if (season && item.seasonId !== season) continue
      const total = counts.get(item.clubId) || {total:0,hommes:0,femmes:0,actives:0,nonActives:0}
      for (const key of ["total","hommes","femmes","actives","nonActives"] as const) total[key] += item[key]
      counts.set(item.clubId,total)
    }
    return data.clubs.filter(c => (!ligue || c.ligueId===ligue) && (!entente || c.ententeId===entente) && (!club || c.id===club)).map(c => ({...c,...(counts.get(c.id)||{total:0,hommes:0,femmes:0,actives:0,nonActives:0})}))
  }, [data,season,ligue,entente,club])
  const picker = (id:string,label:string,value:string,onChange:(value:string)=>void,options:{id:string;label:string}[]) =>
    <Select value={value || "all"} onValueChange={value => onChange(value==="all" ? "" : value)} disabled={loading || error}>
      <SelectTrigger id={id} aria-label={label} className="w-full sm:w-48"><SelectValue placeholder={label}/></SelectTrigger>
      <SelectContent><SelectItem value="all">{label}</SelectItem>{[...new Map(options.filter(o=>o.id).map(o=>[o.id,o])).values()].map(o=><SelectItem key={o.id} value={o.id}>{o.label||o.id}</SelectItem>)}</SelectContent>
    </Select>

  return <>
    <Header title="Licences athlètes" subtitle="Synthèse des licences. Les actions et l’historique sont disponibles dans la fiche de chaque athlète."/>
    <main className="min-w-0 space-y-6 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {picker("season","Toutes les saisons",season,setSeason,data?.seasons || [])}
        <div className="flex flex-wrap gap-2"><Button size="icon" variant="outline" aria-label="Actualiser les licences" disabled={loading} onClick={()=>setRevision(v=>v+1)}><RefreshCw/></Button></div>
      </div>
      <LicenceKpis counts={totals} loading={loading} error={error} season={season?(data?.seasons.find(item=>item.id===season)?.label||season):"Toutes les saisons"}/>
      <Card className="min-w-0">
        <CardHeader><CardTitle>Synthèse territoriale</CardTitle></CardHeader>
        <CardContent className="min-w-0 space-y-4">
          {loading ? <p role="status">Chargement des licences…</p> : error ? <div role="alert"><p>Synthèse temporairement indisponible.</p><Button onClick={()=>setRevision(v=>v+1)}>Réessayer</Button></div> : data ? <>
            <div className="flex flex-wrap gap-2">
              {picker("ligue","Toutes les ligues",ligue,v=>{setLigue(v);setEntente("");setClub("")},data.clubs.map(c=>({id:c.ligueId,label:c.ligueLabel})))}
              {picker("entente","Toutes les ententes",entente,v=>{setEntente(v);setClub("")},data.clubs.filter(c=>!ligue||c.ligueId===ligue).map(c=>({id:c.ententeId,label:c.ententeLabel})))}
              {picker("club","Tous les clubs",club,setClub,data.clubs.filter(c=>(!ligue||c.ligueId===ligue)&&(!entente||c.ententeId===entente)))}
            </div>
            {rows.length ? <DataTable data={rows} columns={columns} idKey="id" searchPlaceholder="Rechercher un club…"/> : <p className="text-sm text-muted-foreground">Aucun club pour ces filtres.</p>}
          </> : null}
          <details className="text-xs text-muted-foreground">
            <summary className="cursor-pointer rounded focus-visible:outline-2 focus-visible:outline-ring">Comprendre les indicateurs</summary>
            <div id="licence-counting-help" className="mt-2 space-y-2">
              <p>Les KPI comptent les enregistrements de licence de la saison sélectionnée, sur tout le périmètre autorisé. Les filtres territoriaux, la recherche et la pagination ne modifient que le tableau.</p>
              <p>Les renouvellements au même numéro à vie restent distincts. Les sexes inconnus ne sont pas ventilés. Le statut enregistré ne préjuge pas de la validité calendaire ; « Autres statuts » inclut les statuts absents ou inconnus.</p>
              <p>Le tableau conserve une ligne par athlète et saison dans chaque synthèse. Ses licences actives nécessitent un statut actif et une affiliation en cours. Sans filtre de saison, les périodes successives sont comptées séparément.</p>
            </div>
          </details>
        </CardContent>
      </Card>
    </main>
  </>
}
