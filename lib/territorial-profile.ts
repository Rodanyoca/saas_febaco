import { readSheet, sheetValuesToRows, readSheetRows, readSheetRowsBatch, type SheetRow } from "@/lib/google-sheets"
import { TerritorialError, type TerritorialKind } from "@/lib/territorial"
import { buildDrivePublicUrl } from "@/lib/google-drive-url"
import { kinshasaCalendarDate } from "@/lib/auth/authorization"
import { formatDateForSheet } from "@/lib/compact-date"

export type ProfileKind = Exclude<TerritorialKind, "equipes">
export type TerritorialRecord = Record<string, string> & { id: string; nom: string; statut: string }
export type StructureContact = { role: string; nom: string; telephone: string; email: string; reference: string; principal: boolean }
export type TerritorialProfile = {
  entity: TerritorialRecord; ligue: TerritorialRecord | null; entente: TerritorialRecord | null
  ententes: TerritorialRecord[]; clubs: TerritorialRecord[]; equipes: TerritorialRecord[]
  contacts: StructureContact[]; contactsAvailable: boolean; relatedCities: string
  athleteCount?: number | null
}
type Sources = { read: typeof readSheetRows; batch: typeof readSheetRowsBatch; contacts?: typeof readSheet }
const defaults: Sources = { read: readSheetRows, batch: readSheetRowsBatch, contacts: readSheet }
const text = (value: unknown) => String(value ?? "").trim()
const collator = new Intl.Collator("fr", { sensitivity: "base", numeric: true })
const sorted = <T extends { nom: string }>(rows: T[]) => [...rows].sort((a, b) => collator.compare(a.nom, b.nom))
const actorKeys: Record<string, string> = { ATHLETES: "id_athlete", COACHS: "id_coach", OFFICIELS: "id_officiel", ARBITRES: "id_arbitre", MEDECINS: "id_medecin", AUTRES: "id_autre_acteur" }
export const structureTypes = { ligues: "STR001", ententes: "STR002", clubs: "STR003" } as const

// Always join the structure type AND identifier before reading any actor source.
export async function loadStructureContacts(kind: ProfileKind, id: string, source: Sources = defaults): Promise<StructureContact[]> {
  const required = ["id_type_structure", "id_entite", "id_type_acteur", "id_acteur", "fonction_contact", "est_contact_principal", "statut"]
  let assignments: SheetRow[]
  if (source.contacts) {
    const grid = await source.contacts({ block: "structure", sheet: "PERSONNES_CONTACT_ENTITES", range: "A:ZZ" })
    const headers = (grid[0] || []).map(value => text(value).toLowerCase())
    if (required.some(key => !headers.includes(key)) || new Set(headers.filter(Boolean)).size !== headers.filter(Boolean).length) throw new Error("SCHEMA_CONTACT_INDISPONIBLE")
    assignments = sheetValuesToRows(grid)
  } else assignments = await source.read({ block: "structure", sheet: "PERSONNES_CONTACT_ENTITES", range: "A:ZZ" })
  if (assignments.some(row => required.some(key => !(key in row)))) throw new Error("SCHEMA_CONTACT_INDISPONIBLE")
  const selected = assignments.filter(row => row.id_type_structure === structureTypes[kind] && row.id_entite === id && row.statut === "ACTIF")
  if (!selected.length) return []
  const types = await source.read({ block: "referentiel", sheet: "TYPES_ACTEURS", range: "A:ZZ" })
  if (types.some(row => !("id_type_acteur" in row) || !("source_donnees" in row))) throw new Error("SCHEMA_CONTACT_INDISPONIBLE")
  const byType = new Map(types.map(row => [row.id_type_acteur, row.source_donnees]))
  const sheets = [...new Set(selected.map(row => byType.get(row.id_type_acteur) || "").filter(sheet => Object.hasOwn(actorKeys, sheet)))]
  const actors = sheets.length ? await source.batch({ block: "acteurs", sheets }) : {}
  const indexes = new Map(sheets.map(sheet => {
    if (!actors[sheet] || actors[sheet].some(row => [actorKeys[sheet], "nom_complet", "telephone", "email"].some(key => !(key in row)))) throw new Error("SCHEMA_CONTACT_INDISPONIBLE")
    const index = new Map<string, SheetRow | null>()
    for (const row of actors[sheet]) { const key = row[actorKeys[sheet]]; if (key) index.set(key, index.has(key) ? null : row) }
    return [sheet, index] as const
  }))
  return selected.map(row => {
    const actor = indexes.get(byType.get(row.id_type_acteur) || "")?.get(row.id_acteur)
    return { role: row.fonction_contact || "Fonction non renseignée", nom: actor?.nom_complet || "Fiche acteur introuvable ou ambiguë", telephone: actor?.telephone || "Non renseigné", email: actor?.email || "Non renseigné", reference: actor ? "" : `${row.id_type_acteur} / ${row.id_acteur}`, principal: row.est_contact_principal.toUpperCase() === "TRUE" }
  }).sort((a, b) => Number(b.principal) - Number(a.principal))
}

export function buildTerritorialProfile(kind: ProfileKind, id: string, data: Record<string, SheetRow[]>, refs: Record<string, SheetRow[]>): TerritorialProfile {
  const index = (rows: SheetRow[], key: string) => {
    const map = new Map<string, SheetRow>()
    for (const row of rows) { const value = text(row[key]); if (!value) continue; if (map.has(value)) throw new TerritorialError("CLE_DUPLIQUEE", "Un identifiant territorial est ambigu. Vérification nécessaire.", 409); map.set(value, row) }
    return map
  }
  const ligues = index(data.LIGUES || [], "id_ligue"), ententes = index(data.ENTENTES || [], "id_entente"), clubs = index(data.CLUBS || [], "id_club")
  const ref = (sheet: string, key: string, label: string) => new Map((refs[sheet] || []).map(row => [row[key], row[label]]))
  const provinces = ref("PROVINCES", "id_province", "nom_province"), villes = ref("VILLES", "id_ville", "nom_ville"), categories = ref("CATEGORIES_CLUB", "id_categorie_club", "nom_categorie_club"), ages = ref("CATEGORIES_AGE", "id_categorie_age", "nom_categorie_age"), sexes = ref("SEXES", "id_sexe", "nom_sexe")
  const league = (row: SheetRow): TerritorialRecord => ({ ...row, id: row.id_ligue, nom: row.nom_ligue || "Non renseigné", statut: row.statut || "Non renseigné", province: provinces.get(row.id_province) || row.id_province || "Non renseigné", anneeCreation: row.annee_creation || row.année_creation || "", dateAffiliation: row.date_affiliation_ligue || "" })
  const agreement = (row: SheetRow): TerritorialRecord => ({ ...row, id: row.id_entente, nom: row.nom_entente || "Non renseigné", statut: row.statut || "Non renseigné", ligueId: row.id_ligue, ligue: ligues.get(row.id_ligue)?.nom_ligue || `Ligue introuvable (${row.id_ligue || "sans référence"})`, ville: villes.get(row.id_ville) || row.id_ville || "Non renseigné", sigle: row.sigle_entente || row.pseudo_entente || "" })
  const club = (row: SheetRow): TerritorialRecord => {
    const parent = ententes.get(row.id_entente), ligue = parent ? ligues.get(parent.id_ligue) : undefined
    return { ...row, id: row.id_club, nom: row.nom_club || "Non renseigné", statut: row.statut || "Non renseigné", ententeId: row.id_entente, ligueId: parent?.id_ligue || "", ententePseudo: parent?.pseudo_entente || parent?.sigle_entente || (parent ? "Pseudo non renseigné" : "Entente introuvable"), dateCreation: row.date_creation || "", observation: row.observations || row.observation || "", entente: parent?.nom_entente || `Entente introuvable (${row.id_entente || "sans référence"})`, ligue: ligue?.nom_ligue || "Ligue introuvable", categorie: categories.get(row.id_categorie_club) || row.id_categorie_club || "Non renseigné", ville: villes.get(row.id_ville) || row.id_ville || "Non renseigné", version: sexes.get(row.id_sexe) || row.id_sexe || "Non renseigné", dateAffiliation: row.date_affiliation || row.date_affiliation_club || "", logoUrl: row.logo_drive_id ? buildDrivePublicUrl(row.logo_drive_id) : row.logo_drive_url || "" }
  }
  const raw = (kind === "ligues" ? ligues : kind === "ententes" ? ententes : clubs).get(id)
  if (!raw) throw new TerritorialError("INTROUVABLE", "Structure introuvable ou hors de votre périmètre.", 404)
  const entity = kind === "ligues" ? league(raw) : kind === "ententes" ? agreement(raw) : club(raw)
  const relatedEntentes = kind === "ligues" ? [...ententes.values()].filter(row => row.id_ligue === id).map(agreement) : []
  const agreementIds = new Set(kind === "ligues" ? relatedEntentes.map(row => row.id) : kind === "ententes" ? [id] : [])
  const relatedClubs = kind === "clubs" ? [entity] : [...clubs.values()].filter(row => agreementIds.has(row.id_entente)).map(club)
  const clubIds = new Set(relatedClubs.map(row => row.id))
  const teams = (data.EQUIPES || []).filter(row => row.id_equipe && clubIds.has(row.id_club)).map(row => ({ ...row, id: row.id_equipe, nom: row.nom_equipe || "Non renseigné", statut: row.statut || "Non renseigné", clubId: row.id_club, club: clubs.get(row.id_club)?.nom_club || row.id_club, categorie: ages.get(row.id_categorie_age) || "Non définie", genre: sexes.get(row.id_sexe) || row.id_sexe || "Non renseigné" }))
  const counts = new Map<string, number>()
  for (const team of teams) counts.set(team.clubId, (counts.get(team.clubId) || 0) + 1)
  const parentEntente = kind === "clubs" ? ententes.get(raw.id_entente) : undefined
  const parentLigue = kind === "ententes" ? ligues.get(raw.id_ligue) : parentEntente ? ligues.get(parentEntente.id_ligue) : undefined
  return { entity, ligue: parentLigue ? league(parentLigue) : null, entente: parentEntente ? agreement(parentEntente) : null, ententes: sorted(relatedEntentes), clubs: sorted(relatedClubs.map(row => ({ ...row, equipeCount: String(counts.get(row.id) || 0) }))), equipes: sorted(teams), contacts: [], contactsAvailable: false, relatedCities: [...new Set(relatedEntentes.map(row => row.ville).filter(value => value && value !== "Non renseigné"))].join(", ") || "Non renseigné" }
}

export async function loadTerritorialProfile(kind: ProfileKind, id: string, source: Sources = defaults): Promise<TerritorialProfile> {
  // These readers inherit the request's existing territorial scope. No actor population.
  const data = await source.batch({ block: "structure", sheets: ["LIGUES", "ENTENTES", "CLUBS", "EQUIPES"], fresh: true })
  const table = kind === "ligues" ? "LIGUES" : kind === "ententes" ? "ENTENTES" : "CLUBS"
  const key = kind === "ligues" ? "id_ligue" : kind === "ententes" ? "id_entente" : "id_club"
  if (!data[table]?.some(row => row[key] === id)) throw new TerritorialError("INTROUVABLE", "Structure introuvable ou hors de votre périmètre.", 404)
  const refs = await source.batch({ block: "referentiel", sheets: ["PROVINCES", "VILLES", "CATEGORIES_CLUB", "CATEGORIES_AGE", "SEXES"] })
  const result = buildTerritorialProfile(kind, id, data, refs)
  if(kind === "ententes") {
    result.athleteCount = null
    try {
      const affiliations = await source.read({block:"affiliations",sheet:"ATHLETE_AFFILIATIONS",range:"A:G"})
      const teamIds = new Set(result.equipes.map(team=>team.id)), today = kinshasaCalendarDate()
      const candidates = new Set<string>()
      for(const affiliation of affiliations) {
        if(!teamIds.has(affiliation.id_equipe) || affiliation.id_statut_affiliation !== "SAF001")continue
        const start = formatDateForSheet(affiliation.date_debut || ""), end = formatDateForSheet(affiliation.date_fin || "")
        if(!start)throw new Error("PERIODE_AFFILIATION_INDISPONIBLE")
        if(start <= today && (!end || today <= end) && affiliation.id_athlete)candidates.add(affiliation.id_athlete)
      }
      // Only the identifier column, never whole person profiles for a KPI.
      const actors = candidates.size ? await source.read({block:"acteurs",sheet:"ATHLETES",range:"A:A"}) : []
      result.athleteCount = countLinkedAthletes(candidates, actors)
    } catch { /* A failed source is unavailable, not a false zero. */ }
  }
  try { result.contacts = await loadStructureContacts(kind, id, source); result.contactsAvailable = true } catch { /* Keep core data available, expose contact unavailability. */ }
  return result
}

export function countLinkedAthletes(candidates: ReadonlySet<string>, actors: SheetRow[]): number {
  const ids = new Set<string>()
  for(const actor of actors) {
    if(!Object.hasOwn(actor,"id_athlete"))throw new Error("COLONNE_IDENTIFIANT_ATHLETE_INDISPONIBLE")
    const id = actor.id_athlete
    if(!id)continue
    if(ids.has(id) && candidates.has(id))throw new Error("IDENTIFIANT_ATHLETE_AMBIGU")
    ids.add(id)
  }
  return [...candidates].filter(id=>ids.has(id)).length
}
