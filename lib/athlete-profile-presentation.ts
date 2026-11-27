import { formatDateForDisplay, formatDateForSheet } from "./compact-date"
import { actorSexLabel } from "./actor-presentation"
export type AffiliationSnapshot = { items: Record<string,string>[]; status: "loading" | "ready" | "error" }
export function athleteSex(value: unknown) {
  const sex = actorSexLabel(value)
  return sex === "M" ? "Masculin" : sex === "F" ? "Féminin" : sex || "Non renseigné"
}
export function athleteAffiliationSummary(snapshot: AffiliationSnapshot, today: string) {
  if (snapshot.status !== "ready") { const label = snapshot.status === "loading" ? "Chargement…" : "Indisponible"; return { club: label, first: label } }
  const clubs = new Map<string,string>(), dates: string[] = []
  let invalidDate = false, currentInvalid = false
  for (const row of snapshot.items) {
    let start: string, end: string
    try { start = formatDateForSheet(row.date_debut || ""); end = formatDateForSheet(row.date_fin || ""); if (!start || (end && start > end)) throw Error("DATE_INVALIDE") }
    catch { invalidDate = true; if (row.id_statut_affiliation === "SAF001") currentInvalid = true; continue }
    dates.push(start)
    if (row.id_statut_affiliation !== "SAF001" || start > today || (end && end < today)) continue
    if (!row.clubId || !row.club || row.anomalie) { currentInvalid = true; continue }
    clubs.set(row.clubId,row.club)
  }
  return {
    club: currentInvalid ? "Rattachement à vérifier" : clubs.size > 1 ? "Plusieurs clubs actuels à vérifier" : [...clubs.values()][0] || "Aucune affiliation active",
    first: invalidDate ? "Dates à vérifier" : dates.length ? formatDateForDisplay(dates.sort()[0]) : "Non renseignée",
  }
}
export function lifetimeLicenceNumber(rows: { athleteId?: string; numero: string }[], athleteId: string) {
  const numbers = new Set(rows.filter(row => row.athleteId === athleteId).map(row => row.numero?.trim()).filter(Boolean))
  return numbers.size > 1 ? "Numéros à vérifier" : [...numbers][0] || "Aucun numéro renseigné"
}
export function kinshasaDay(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Kinshasa", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now)
  const value = (type: string) => parts.find(part => part.type === type)?.value
  return `${value("year")}-${value("month")}-${value("day")}`
}
