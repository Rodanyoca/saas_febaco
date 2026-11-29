import { groupStatuses, statusSummary, type DataRow } from "@/lib/dashboard/calculations"

export type DashboardAffiliationSummary = ReturnType<typeof summarizeDashboardAffiliations>
export type DashboardLicenceSummary = ReturnType<typeof summarizeDashboardLicences>

export function summarizeDashboardAffiliations(rows: DataRow[]) {
  return { ...statusSummary(rows), statuses: groupStatuses(rows, "statut") }
}

const normalize = (value: unknown) => String(value ?? "").trim().normalize("NFD").replace(/\p{Diacritic}/gu, "").toUpperCase()

export function summarizeDashboardLicences(athleteRows: DataRow[], actorRows: DataRow[], statusRows: DataRow[], today = new Date().toISOString().slice(0, 10)) {
  const statuses = new Map(statusRows.map((row) => [String(row.id_statut_licence ?? "").trim(), normalize(row.nom_statut_licence)]))
  const families = ["Athlètes", "Entraîneurs", "Arbitres", "Médecins", "Officiels"].map(label => ({label,total:0,active:0,expired:0}))
  const byType = new Map([["TAC002",families[1]],["TAC004",families[2]],["TAC005",families[3]],["TAC003",families[4]]])
  let total=0, active=0, expired=0
  const count = (rows:DataRow[], athletes:boolean) => {
    for (const row of rows) {
      const status = statuses.get(String(row.id_statut_licence ?? "").trim())
      const isExpired = status?.includes("EXPIRE") || Boolean(String(row.date_fin_validite ?? "").trim() && String(row.date_fin_validite) < today)
      const isActive = status === "ACTIVE" && !isExpired
      total++; if(isActive)active++; if(isExpired)expired++
      const family = athletes ? families[0] : byType.get(row.id_type_acteur as string)
      if(family){family.total++; if(isActive)family.active++; if(isExpired)family.expired++}
    }
  }
  count(athleteRows,true); count(actorRows,false)
  return {total,active,expired,families}
}
