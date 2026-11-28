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
  return <section aria-label="Indicateurs globaux des licences" aria-describedby="licence-counting-help" aria-busy={loading} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
    {cards.map(([label,key])=><Card key={key} title={`${season} — Enregistrements du périmètre autorisé`}><CardContent className="p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      {loading?<span className="mt-1 block h-8 w-16 animate-pulse rounded bg-muted" aria-label="Chargement"/>:<p className="mt-1 text-2xl font-bold">{error?"—":counts[key].toLocaleString("fr-FR")}</p>}
    </CardContent></Card>)}
  </section>
}
