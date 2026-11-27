import { normalizeSexId, actorConfig, type ActorKind } from "@/lib/actors"
import { percent, statusSummary } from "@/lib/dashboard/calculations"
import { summarizeDashboardAffiliations, summarizeDashboardLicences } from "@/lib/dashboard/affiliation-summary"
import { kinshasaCalendarDate } from "@/lib/auth/authorization"
import type { SheetRow } from "@/lib/google-sheets"

type TerritoryRow = { label: string; total: number; active: number; inactive: number; unknown: number; share: string }
type ActorRow = { label: string; total: number; men: number; women: number; active: number; inactive: number }
export type DashboardSummary = {
  view: "summary"; refreshedAt: string
  available: { structure: boolean; acteurs: boolean; affiliations: boolean; licences: boolean }
  totals: { structures: number | null; actors: number | null; affiliations: number | null; licences: number | null }
  territorialRows: TerritoryRow[]; actorRows: ActorRow[]
  affiliationSummary: Pick<ReturnType<typeof summarizeDashboardAffiliations>, "total" | "active" | "inactive" | "unknown"> | null
  licenceSummary: ReturnType<typeof summarizeDashboardLicences> | null
  errors: string[]
}
const activeActorStatuses = new Set(["actif", "active", "en cours", "valide", "validée", "validee"])

export function buildDashboardSummary(data: Record<string, Record<string, SheetRow[]>>, structure: Record<string, SheetRow[]>, failed: ReadonlySet<string>, now = new Date()): DashboardSummary {
  const available = { structure: !failed.has("structure"), acteurs: !failed.has("acteurs"), affiliations: !failed.has("affiliations") && !failed.has("referentiel"), licences: !failed.has("licences") && !failed.has("referentiel") }
  const territory = [["Ligues", "ligues"], ["Ententes", "ententes"], ["Clubs", "clubs"], ["Équipes", "equipes"]].map(([label, key]) => ({ label, rows: (structure[key] || []).filter(row => row.id && row.nom) }))
  const totalStructures = territory.reduce((sum, group) => sum + group.rows.length, 0)
  const territorialRows = available.structure ? territory.map(({ label, rows }) => { const stats = statusSummary(rows); return { label, ...stats, share: `${percent(stats.total, totalStructures)} %` } }) : []
  const families: [ActorKind, string][] = [["athletes", "Athlètes"], ["coachs", "Entraîneurs"], ["arbitres", "Arbitres"], ["officiels", "Officiels"], ["medecins", "Médecins"], ["autres", "Autres acteurs"]]
  const actorRows = available.acteurs ? families.map(([kind, label]) => {
    let total = 0, men = 0, women = 0, active = 0
    for (const row of data.acteurs?.[actorConfig[kind].sheet] || []) {
      if (!row[actorConfig[kind].id]?.trim() || !row.nom_complet?.trim()) continue
      total++
      const sex = normalizeSexId(row.id_sexe)
      if (sex === "SEX001") men++
      if (sex === "SEX002") women++
      if (activeActorStatuses.has(String(row.statut || "").trim().toLowerCase())) active++
    }
    return { label, total, men, women, active, inactive: total - active }
  }) : []
  const references = data.referentiel || {}
  const affiliationStatuses = new Map((references.STATUTS_AFFILIATION || []).map(row => [row.id_statut_affiliation, row.nom_statut_affiliation]))
  const affiliationRows = ["ATHLETE_AFFILIATIONS", "COACH_AFFILIATIONS", "MEDECINS_AFFILIATIONS", "OFFICIELS_AFFILIATIONS"].flatMap(sheet => data.affiliations?.[sheet] || []).map(row => ({ statut: affiliationStatuses.get(row.id_statut_affiliation) || row.id_statut_affiliation }))
  const affiliationMetrics = available.affiliations ? summarizeDashboardAffiliations(affiliationRows) : null
  const affiliationSummary = affiliationMetrics ? { total: affiliationMetrics.total, active: affiliationMetrics.active, inactive: affiliationMetrics.inactive, unknown: affiliationMetrics.unknown } : null
  const licenceSummary = available.licences ? summarizeDashboardLicences(data.licences?.ATHLETE_LICENCES || [], data.licences?.ACTEURS_LICENCES || [], references.STATUT_LICENCE || [], kinshasaCalendarDate(now)) : null
  const labels: Record<string, string> = { structure: "Structures territoriales", acteurs: "Acteurs", affiliations: "Affiliations", licences: "Licences", referentiel: "Référentiels" }
  return { view: "summary", refreshedAt: now.toISOString(), available, totals: { structures: available.structure ? totalStructures : null, actors: available.acteurs ? actorRows.reduce((sum, row) => sum + row.total, 0) : null, affiliations: affiliationSummary?.total ?? null, licences: licenceSummary?.total ?? null }, territorialRows, actorRows, affiliationSummary, licenceSummary, errors: [...failed].map(block => `${labels[block] || "Source"} : données indisponibles`) }
}
