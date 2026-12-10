import { readSheetRowsBatch, type SheetRow } from "@/lib/google-sheets"
import { formatDateForSheet } from "./compact-date"
import { kinshasaCalendarDate } from "./auth/authorization"
import { loadSeasonSettings } from "./current-season"
import { currentSeasonLicenceIndex } from "./current-season-domain"
import { coachLicenceIndex } from "./coach-licence-index"

export type ClubActor = { id: string; nom: string; sexe: string; telephone: string; email: string; statut: string; fonction: string; licence: string }
export type ClubActorGroups = Record<"athletes" | "coachs" | "medecins" | "officiels", ClubActor[]>
export type ClubActors = { groups: ClubActorGroups; available: boolean; ignored: number; licencesAvailable: boolean; kpis: { total: number; athletes: number; staff: number; active: number } }
const definitions = [
  ["athletes", "ATHLETES", "id_athlete", "ATHLETE_AFFILIATIONS"],
  ["coachs", "COACHS", "id_coach", "COACH_AFFILIATIONS"],
  ["medecins", "MEDECINS", "id_medecin", "MEDECINS_AFFILIATIONS"],
  ["officiels", "OFFICIELS", "id_officiel", "OFFICIELS_AFFILIATIONS"],
] as const
const text = (value: unknown) => String(value ?? "").trim()
const collator = new Intl.Collator("fr", { sensitivity: "base", numeric: true })
export function emptyClubActors(available = false): ClubActors {
  return { groups: { athletes: [], coachs: [], medecins: [], officiels: [] }, available, ignored: 0, licencesAvailable: true, kpis: { total: 0, athletes: 0, staff: 0, active: 0 } }
}

export function buildClubActors(clubId: string, teamIds: ReadonlySet<string>, affiliations: Record<string, SheetRow[]>, actors: Record<string, SheetRow[]>, refs: Record<string, SheetRow[]>, today: string): ClubActors {
  const result = emptyClubActors(true)
  const functions = new Map((refs.FONCTIONS || []).map(row => [text(row.id_fonction), text(row.nom_fonction)]))
  for (const [kind, sheet, key, relations] of definitions) {
    const identities = new Map<string, SheetRow>(), ambiguous = new Set<string>()
    const selectedIds = new Set((affiliations[relations] || []).map(row => text(row[key])))
    for (const actor of actors[sheet] || []) { const id = text(actor[key]); if (!id || !selectedIds.has(id)) continue; if (identities.has(id)) ambiguous.add(id); identities.set(id, actor) }
    const members = new Map<string, ClubActor>()
    for (const row of affiliations[relations] || []) {
      // FEBACO: athletes, coaches and doctors join a club through its real teams.
      if (kind === "officiels" ? row.id_type_entite !== "STR003" || row.id_entite !== clubId : !teamIds.has(row.id_equipe)) continue
      if (row.id_statut_affiliation !== "SAF001") continue
      let start: string, end: string
      try { start = formatDateForSheet(text(row.date_debut)); end = formatDateForSheet(text(row.date_fin)); if (!start || (end && end < start)) throw Error("PERIODE_INVALIDE") } catch { result.ignored++; continue }
      if (start > today || (end && end < today)) continue
      const id = text(row[key]), actor = identities.get(id)
      if (!actor || ambiguous.has(id) || !text(actor.nom_complet)) { result.ignored++; continue }
      const fonction = functions.get(text(row.id_fonction)) || ""
      const previous = members.get(id)
      if (previous) { if (fonction && !previous.fonction.split(" · ").includes(fonction)) previous.fonction = [previous.fonction, fonction].filter(Boolean).join(" · "); continue }
      members.set(id, { id, nom: text(actor.nom_complet), sexe: rowSex(actor.id_sexe), telephone: text(actor.telephone), email: text(actor.email), statut: text(actor.statut), fonction, licence: "—" })
    }
    result.groups[kind] = [...members.values()].sort((a,b) => collator.compare(a.nom,b.nom))
  }
  const all = Object.values(result.groups).flat()
  result.kpis = { total: all.length, athletes: result.groups.athletes.length, staff: all.length - result.groups.athletes.length, active: all.filter(row => ["ACTIF", "ACTIVE"].includes(row.statut.toUpperCase())).length }
  return result
}
function rowSex(id: string) { return id === "SEX001" ? "Masculin" : id === "SEX002" ? "Féminin" : id === "SEX099" ? "Autre" : "Non renseigné" }

type Sources = { batch: typeof readSheetRowsBatch; season: typeof loadSeasonSettings }
export async function loadClubActors(clubId: string, teams: { id: string }[], source: Sources = { batch: readSheetRowsBatch, season: loadSeasonSettings }): Promise<ClubActors> {
  try {
    const affiliations = await source.batch({ block: "affiliations", sheets: definitions.map(def => def[3]) })
    const teamIds = new Set(teams.map(team => team.id))
    // Filter before loading identities or licences; no per-person Google call.
    const selected = Object.fromEntries(definitions.map(([kind,,,sheet]) => [sheet, (affiliations[sheet] || []).filter(row => kind === "officiels" ? row.id_type_entite === "STR003" && row.id_entite === clubId : teamIds.has(row.id_equipe))]))
    const sheets = definitions.filter(([, , , sheet]) => selected[sheet].length).map(def => def[1])
    if (!sheets.length) return emptyClubActors(true)
    const [actors, refs] = await Promise.all([source.batch({ block: "acteurs", sheets }), source.batch({ block: "referentiel", sheets: ["FONCTIONS"] })])
    const today = kinshasaCalendarDate(), result = buildClubActors(clubId,teamIds,selected,actors,refs,today)
    if (result.groups.athletes.length || result.groups.coachs.length) {
      try {
        const sheets = [...(result.groups.athletes.length ? ["ATHLETE_LICENCES"] : []), ...(result.groups.coachs.length ? ["ACTEURS_LICENCES"] : [])]
        const [licences, statuses, season] = await Promise.all([
          source.batch({ block: "licences", sheets }),
          result.groups.coachs.length ? source.batch({ block: "referentiel", sheets: ["STATUT_LICENCE"] }) : Promise.resolve({ STATUT_LICENCE: [] }),
          result.groups.athletes.length ? source.season() : Promise.resolve(null),
        ])
        const athleteIds = new Set(result.groups.athletes.map(actor => actor.id)), coachIds = new Set(result.groups.coachs.map(actor => actor.id))
        const athleteIndex = currentSeasonLicenceIndex((licences.ATHLETE_LICENCES || []).filter(row => athleteIds.has(text(row.id_athlete))), season?.currentSeasonId || "")
        const coachIndex = coachLicenceIndex((licences.ACTEURS_LICENCES || []).filter(row => text(row.id_type_acteur) === "TAC002" && coachIds.has(text(row.id_acteur))), statuses.STATUT_LICENCE || [], today)
        for (const actor of result.groups.athletes) actor.licence = athleteIndex.get(actor.id)?.licenceDisplay || "—"
        for (const actor of result.groups.coachs) { const licence = coachIndex.get(actor.id); actor.licence = licence?.licenceAmbiguous ? "Licence ambiguë" : licence?.licenceDisplay || "—" }
      } catch { result.licencesAvailable = false; for (const actor of [...result.groups.athletes,...result.groups.coachs]) actor.licence = "Indisponible" }
    }
    return result
  } catch { return emptyClubActors(false) }
}
