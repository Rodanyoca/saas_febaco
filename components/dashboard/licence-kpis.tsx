import { Card, CardContent } from "@/components/ui/card"
import type { LicenceKpiCounts } from "@/lib/licence-kpi"

const cards = [
  ["Total des licences", "total"],
  ["Licences masculines", "hommes"],
  ["Licences féminines", "femmes"],
  ["Statut actif enregistré", "actives"],
  ["Autres statuts", "nonActives"],
] as const

export function LicenceKpis({counts,loading,error,season}:{counts:LicenceKpiCounts;loading:boolean;error:boolean;season:string}) {
  return <section aria-label="Indicateurs globaux des licences" aria-busy={loading} className="space-y-3">
    <p className="text-sm text-muted-foreground">{season} · Enregistrements de licence du périmètre autorisé. Les filtres territoriaux, la recherche et la pagination du tableau ne modifient pas ces indicateurs.</p>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">{cards.map(([label,key])=><Card key={key}><CardContent className="p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      {loading?<span className="mt-1 block h-8 w-16 animate-pulse rounded bg-muted" aria-label="Chargement"/>:<p className="mt-1 text-2xl font-bold">{error?"—":counts[key].toLocaleString("fr-FR")}</p>}
    </CardContent></Card>)}</div>
    <p className="text-xs text-muted-foreground">Une ligne = un enregistrement, y compris les renouvellements au même numéro à vie. Les sexes inconnus ne sont pas ventilés. Le statut enregistré ne préjuge pas de la validité calendaire ; « Autres statuts » inclut les statuts absents ou inconnus.</p>
  </section>
}
