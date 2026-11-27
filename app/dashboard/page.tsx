"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { Header } from "@/components/dashboard/header"
import { AnalyticsTable, DashboardSection, EmptyAnalyticsState, StatGrid, StatValue } from "@/components/dashboard/analytics"
import { Button } from "@/components/ui/button"
import type { DashboardSummary } from "@/lib/dashboard/summary"

const count = (value: number | null | undefined) => typeof value === "number" ? value.toLocaleString("fr-FR") : "—"

export default function DashboardPage() {
  const [data, setData] = useState<DashboardSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const request = useRef<AbortController | null>(null)
  const load = useCallback(async () => {
    if (request.current && !request.current.signal.aborted) return
    const controller = new AbortController()
    request.current = controller
    setLoading(true); setError("")
    const current = () => request.current === controller && !controller.signal.aborted
    try {
      const response = await fetch("/api/dashboard?view=summary", { cache: "no-store", signal: controller.signal })
      const payload = await response.json()
      if (!response.ok || payload?.view !== "summary" || !payload.available || !payload.totals || !Array.isArray(payload.territorialRows) || !Array.isArray(payload.actorRows) || !Array.isArray(payload.errors) || typeof payload.refreshedAt !== "string" || Number.isNaN(Date.parse(payload.refreshedAt))) throw new Error("Synthèse indisponible")
      if (current()) setData(payload)
    } catch { if (current()) setError("Lecture du tableau de bord impossible. Réessayez.") }
    finally { if (current()) { request.current = null; setLoading(false) } }
  }, [])
  useEffect(() => { void load(); return () => request.current?.abort() }, [load])

  const affiliations = data?.affiliationSummary, licences = data?.licenceSummary
  return <div className="flex min-w-0 flex-col">
    <Header title="Tableau de bord" subtitle="Référentiel fédéral, structures, acteurs, compétitions et administration" />
    <main className="min-w-0 flex-1 space-y-8 p-4 md:p-6" aria-busy={loading}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
        <p className="text-sm text-muted-foreground">{data ? <>Dernière actualisation : <time dateTime={data.refreshedAt} className="font-medium text-foreground">{new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "medium", timeZone: "Africa/Kinshasa" }).format(new Date(data.refreshedAt))}</time></> : loading ? "Actualisation en cours" : "Aucune actualisation confirmée"}</p>
        <Button variant="outline" onClick={() => void load()} disabled={loading}>{loading ? "Actualisation…" : "Actualiser"}</Button>
      </div>
      {error ? <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm"><p>{error}</p>{data ? <p className="mt-1">Les dernières données chargées restent affichées.</p> : null}</div> : null}
      {data?.errors.length ? <div role="status" className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 text-sm"><p className="font-medium">Données partielles</p><p className="mt-1">{data.errors.length} source{data.errors.length > 1 ? "s" : ""} indisponible{data.errors.length > 1 ? "s" : ""}. Les indicateurs concernés sont signalés.</p></div> : null}
      {!data ? <EmptyAnalyticsState>{loading ? "Chargement des indicateurs du tableau de bord…" : "Les indicateurs sont momentanément indisponibles."}</EmptyAnalyticsState> : <>
        <DashboardSection title="Synthèse générale"><StatGrid>
          <StatValue label="Structures territoriales" value={count(data.totals.structures)} detail="Ligues, ententes, clubs et équipes" />
          <StatValue label="Acteurs enregistrés" value={count(data.totals.actors)} detail="Toutes les familles d’acteurs" />
          <StatValue label="Compétitions" value={0} />
          <StatValue label="Licences" value={count(data.totals.licences)} />
          <StatValue label="Affiliations" value={count(data.totals.affiliations)} detail={affiliations ? `${affiliations.active} actives · ${affiliations.inactive} inactives` : "Source momentanément indisponible"} />
          <StatValue label="Résultats de compétitions" value={0} />
          <StatValue label="Équipes nationales" value={0} />
          <StatValue label="Résultats nationaux" value={0} />
        </StatGrid></DashboardSection>
        <DashboardSection title="Référentiel territorial" description="État des structures enregistrées dans FEBACO.">
          {data.available.structure ? <AnalyticsTable rows={data.territorialRows} columns={[{key:"label",label:"Niveau territorial"},{key:"total",label:"Total",align:"right"},{key:"active",label:"Actif",align:"right"},{key:"inactive",label:"Inactif",align:"right"},{key:"unknown",label:"Statut non renseigné",align:"right"},{key:"share",label:"Part du total",align:"right"}]} /> : <EmptyAnalyticsState>Source territoriale momentanément indisponible.</EmptyAnalyticsState>}
        </DashboardSection>
        <DashboardSection title="Référentiel des acteurs">
          {data.available.acteurs ? <AnalyticsTable rows={data.actorRows} columns={[{key:"label",label:"Type d’acteur"},{key:"total",label:"Total",align:"right"},{key:"men",label:"Hommes",align:"right"},{key:"women",label:"Femmes",align:"right"},{key:"active",label:"Actifs",align:"right"},{key:"inactive",label:"Autres statuts",align:"right"}]} /> : <EmptyAnalyticsState>Source des acteurs momentanément indisponible.</EmptyAnalyticsState>}
        </DashboardSection>
        <DashboardSection title="Affiliations">
          {affiliations ? <AnalyticsTable rows={[{label:"Affiliations",total:affiliations.total,active:affiliations.active,inactive:affiliations.inactive}]} columns={[{key:"label",label:"Type"},{key:"total",label:"Total",align:"right"},{key:"active",label:"Actives",align:"right"},{key:"inactive",label:"Inactives",align:"right"}]} /> : <EmptyAnalyticsState>Source des affiliations momentanément indisponible.</EmptyAnalyticsState>}
        </DashboardSection>
        <DashboardSection title="Licences" description="Répartition par famille d’acteurs.">
          {licences ? <AnalyticsTable rows={licences.families} columns={[{key:"label",label:"Famille"},{key:"total",label:"Licences",align:"right"},{key:"active",label:"Actives",align:"right"},{key:"expired",label:"Expirées",align:"right"}]} /> : <EmptyAnalyticsState>Source des licences momentanément indisponible.</EmptyAnalyticsState>}
        </DashboardSection>
        <DashboardSection title="Compétitions"><EmptyAnalyticsState>Bientôt disponible</EmptyAnalyticsState></DashboardSection>
        <DashboardSection title="Équipes nationales"><EmptyAnalyticsState>Bientôt disponible</EmptyAnalyticsState></DashboardSection>
        <DashboardSection title="Activités récentes"><EmptyAnalyticsState>Bientôt disponible</EmptyAnalyticsState></DashboardSection>
        <DashboardSection title="Documents récents"><EmptyAnalyticsState>Bientôt disponible</EmptyAnalyticsState></DashboardSection>
      </>}
    </main>
  </div>
}
