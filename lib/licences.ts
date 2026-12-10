import type { AccessScope } from "@/lib/auth-scope";
import { formatDateForSheet } from "@/lib/compact-date";
import { kinshasaDay } from "@/lib/athlete-profile-presentation";
import { appendSheetRowsAtomically, readSheetRows, upsertSheetRowsAtomically, type SheetRow } from "@/lib/google-sheets";

const clean = (value: unknown) => String(value ?? "").trim();
const seasonCollator = new Intl.Collator("fr", { numeric: true });
const nameCollator = new Intl.Collator("fr");
function activeAffiliation(row: SheetRow, today = kinshasaDay()) {
  try {
    const start = formatDateForSheet(clean(row.date_debut)), end = formatDateForSheet(clean(row.date_fin));
    return clean(row.id_statut_affiliation) === "SAF001" && !!start && start <= today && (!end || end >= today);
  } catch { return false; }
}
function permanentNumber(rows: SheetRow[], athleteId: string, supplied = "") {
  const numbers = [...new Set(rows.filter(row => clean(row.id_athlete) === athleteId).map(row => clean(row.numero_licence)).filter(Boolean))];
  if (numbers.length > 1 || (numbers.length === 1 && supplied && supplied !== numbers[0])) throw new LicenceError("NUMERO_IMMUABLE", "Le numéro de licence attribué à vie doit être conservé.", 409, { numero_licence: "Conservez le numéro officiel existant." });
  const number = numbers[0] || supplied;
  if (number && rows.some(row => clean(row.id_athlete) !== athleteId && clean(row.numero_licence) === number)) throw new LicenceError("NUMERO_PARTAGE", "Ce numéro est déjà attribué à un autre athlète.", 409, { numero_licence: "Numéro officiel indisponible." });
  return number;
}
export class LicenceError extends Error {
  constructor(public code: string, message: string, public status = 400, public fields: Record<string, string> = {}) { super(message); }
}

type Dependencies = { readRows: typeof readSheetRows; appendRows: typeof appendSheetRowsAtomically; upsertRows: typeof upsertSheetRowsAtomically };
const defaults: Dependencies = { readRows: readSheetRows, appendRows: appendSheetRowsAtomically, upsertRows: upsertSheetRowsAtomically };
type IdFactory = (context: { seasonLabel: string; existing: SheetRow[]; offset: number }) => string;
type Filters = { seasonId?: string; teamId?: string; statusId?: string; athleteId?: string; search?: string };
type EligibilityQuery = { mode: "ATHLETE"; seasonId: string; athleteId: string } | { mode: "EQUIPE"; seasonId: string; teamId: string };

async function load(deps: Dependencies, fresh = false) {
  const [licences, affiliations, athletes, teams, clubs, ententes, ligues, seasons, statuses, sexes] = await Promise.all([
    deps.readRows({ block: "licences", sheet: "ATHLETE_LICENCES", range: "A:H", fresh }),
    deps.readRows({ block: "affiliations", sheet: "ATHLETE_AFFILIATIONS", range: "A:G", fresh }),
    deps.readRows({ block: "acteurs", sheet: "ATHLETES", range: "A:ZZ" }),
    deps.readRows({ block: "structure", sheet: "EQUIPES", range: "A:ZZ" }),
    deps.readRows({ block: "structure", sheet: "CLUBS", range: "A:ZZ" }),
    deps.readRows({ block: "structure", sheet: "ENTENTES", range: "A:ZZ" }),
    deps.readRows({ block: "structure", sheet: "LIGUES", range: "A:ZZ" }),
    deps.readRows({ block: "referentiel", sheet: "SAISON", range: "A:C" }),
    deps.readRows({ block: "referentiel", sheet: "STATUT_LICENCE", range: "A:D" }),
    deps.readRows({ block: "referentiel", sheet: "SEXES", range: "A:C" }),
  ]);
  return { licences, affiliations, athletes, teams, clubs, ententes, ligues, seasons, statuses, sexes };
}

function indexes(data: Awaited<ReturnType<typeof load>>) {
  return {
    athletes: new Map(data.athletes.map((row) => [clean(row.id_athlete), row])), teams: new Map(data.teams.map((row) => [clean(row.id_equipe), row])),
    clubs: new Map(data.clubs.map((row) => [clean(row.id_club), row])), ententes: new Map(data.ententes.map((row) => [clean(row.id_entente), row])),
    ligues: new Map(data.ligues.map((row) => [clean(row.id_ligue), row])), sexes: new Map(data.sexes.map((row) => [clean(row.id_sexe), clean(row.nom_sexe) || clean(row.id_sexe)])),
    seasons: new Map(data.seasons.map((row) => [clean(row.id_saison), clean(row.nom_saison) || clean(row.id_saison)])),
    statuses: new Map(data.statuses.map((row) => [clean(row.id_statut_licence), clean(row.nom_statut_licence) || clean(row.id_statut_licence)])),
    affiliations: new Map(data.affiliations.map((row) => [clean(row.id_affiliation_athlete), row])),
  };
}

function territory(affiliation: SheetRow, maps: ReturnType<typeof indexes>) {
  const team = maps.teams.get(clean(affiliation.id_equipe)), club = maps.clubs.get(clean(team?.id_club)), entente = maps.ententes.get(clean(club?.id_entente));
  return { team, club, entente, teamId: clean(team?.id_equipe), clubId: clean(club?.id_club), ententeId: clean(club?.id_entente), ligueId: clean(entente?.id_ligue) || clean(club?.id_ligue_historique) };
}

function allowed(scope: AccessScope, item: { ententeId: string; ligueId: string }) {
  return scope.role === "federal" || (scope.role === "ligue" ? item.ligueId === scope.ligueId : item.ententeId === scope.ententeId);
}

function view(row: SheetRow, maps: ReturnType<typeof indexes>, today?: string) {
  const affiliation = maps.affiliations.get(clean(row.id_affiliation_athlete)) || {}, athlete = maps.athletes.get(clean(row.id_athlete)), place = territory(affiliation, maps);
  const affiliationActive = activeAffiliation(affiliation, today) && clean(affiliation.id_athlete) === clean(row.id_athlete);
  const sexId = clean(athlete?.id_sexe), ligue = maps.ligues.get(place.ligueId);
  return { affiliationActive, valid: affiliationActive && clean(row.id_statut_licence) === "STL001", validity: !affiliationActive ? "Affiliation inactive ou introuvable" : clean(row.id_statut_licence) === "STL001" ? "Valide" : "Non active", __key: clean(row.id_licence), id: clean(row.id_licence), athleteId: clean(row.id_athlete), athleteNom: clean(athlete?.nom_complet) || clean(row.id_athlete), sexId, sexe: maps.sexes.get(sexId) || sexId, affiliationId: clean(row.id_affiliation_athlete), equipeId: place.teamId, equipeNom: clean(place.team?.nom_equipe) || place.teamId, clubId: place.clubId, clubNom: clean(place.club?.nom_club) || place.clubId, structure: clean(place.club?.nom_club) || clean(place.team?.nom_equipe) || "-", ententeId: place.ententeId, ententeNom: clean(place.entente?.nom_entente) || place.ententeId, ligueId: place.ligueId, ligueNom: clean(ligue?.nom_ligue) || place.ligueId, seasonId: clean(row.id_saison), saison: maps.seasons.get(clean(row.id_saison)) || clean(row.id_saison), numero: clean(row.numero_licence), dateDelivrance: clean(row.date_delivrance), statusId: clean(row.id_statut_licence), statut: maps.statuses.get(clean(row.id_statut_licence)) || clean(row.id_statut_licence), observations: clean(row.observations), observation: clean(row.observations) };
}

export async function listAthleteLicences(filters: Filters, scope: AccessScope, deps: Dependencies = defaults) {
  const data = await load(deps), maps = indexes(data), search = clean(filters.search).toLocaleLowerCase("fr"), today = kinshasaDay();
  const licences = data.licences.filter((row) => !filters.athleteId || clean(row.id_athlete) === filters.athleteId).map((row) => view(row, maps, today)).filter((item) => allowed(scope, item)).filter((item) => !filters.seasonId || item.seasonId === filters.seasonId).filter((item) => !filters.teamId || item.equipeId === filters.teamId).filter((item) => !filters.statusId || item.statusId === filters.statusId).filter((item) => !search || `${item.athleteNom} ${item.athleteId} ${item.numero}`.toLocaleLowerCase("fr").includes(search)).sort((a, b) => seasonCollator.compare(b.saison, a.saison) || b.dateDelivrance.localeCompare(a.dateDelivrance) || nameCollator.compare(a.athleteNom, b.athleteNom));
  const teams = data.teams.map((team) => { const club = maps.clubs.get(clean(team.id_club)), entente = maps.ententes.get(clean(club?.id_entente)), ligueId = clean(entente?.id_ligue) || clean(club?.id_ligue_historique); return { id: clean(team.id_equipe), label: clean(team.nom_equipe) || clean(team.id_equipe), clubId: clean(club?.id_club), clubLabel: clean(club?.nom_club), ententeId: clean(club?.id_entente), ententeLabel: clean(entente?.nom_entente), ligueId, ligueLabel: clean(maps.ligues.get(ligueId)?.nom_ligue) }; }).filter((team) => team.id && allowed(scope, team));
  const clubs = data.clubs.map(club=>{const entente=maps.ententes.get(clean(club.id_entente)),ligueId=clean(entente?.id_ligue)||clean(club.id_ligue_historique);return {id:clean(club.id_club),label:clean(club.nom_club),ententeId:clean(club.id_entente),ententeLabel:clean(entente?.nom_entente),ligueId,ligueLabel:clean(maps.ligues.get(ligueId)?.nom_ligue)}}).filter(club=>club.id&&allowed(scope,club));
  const unique = [...new Map(licences.map((item) => [`${item.athleteId}:${item.seasonId}`, item])).values()];
  const summarize = (rows: typeof unique) => ({ total: rows.length, hommes: rows.filter((item) => item.sexId === "SEX001").length, femmes: rows.filter((item) => item.sexId === "SEX002").length, actives: rows.filter((item) => item.valid).length, nonActives: rows.filter((item) => !item.valid).length });
  const summary = summarize(unique);
  const teamCounts = new Map<string, ReturnType<typeof summarize>>();
  for (const item of unique) {
    const counts = teamCounts.get(item.equipeId) || {total:0,hommes:0,femmes:0,actives:0,nonActives:0};
    counts.total++; if(item.sexId === "SEX001")counts.hommes++; if(item.sexId === "SEX002")counts.femmes++;
    if(item.valid)counts.actives++;else counts.nonActives++;
    teamCounts.set(item.equipeId,counts);
  }
  const teamSummary = teams.filter(team => teamCounts.has(team.id)).map(team => ({...team,...teamCounts.get(team.id)!}));
  return { licences, summary, teamSummary, references: { clubs, seasons: [...maps.seasons].map(([id, label]) => ({ id, label })).sort((a, b) => seasonCollator.compare(b.label, a.label)), statuses: [...maps.statuses].map(([id, label]) => ({ id, label })), teams, athletes: [] } };
}

export async function athleteLicenceOptions(deps: Dependencies = defaults) {
  const [seasons, statuses] = await Promise.all([deps.readRows({block:"referentiel",sheet:"SAISON",range:"A:C"}), deps.readRows({block:"referentiel",sheet:"STATUT_LICENCE",range:"A:D"})]);
  return {seasons: seasons.map(row=>({id:clean(row.id_saison),label:clean(row.nom_saison)})).filter(row=>row.id), statuses:statuses.map(row=>({id:clean(row.id_statut_licence),label:clean(row.nom_statut_licence)})).filter(row=>row.id)};
}

export async function athleteLicenceClubSummary(scope: AccessScope, deps: Dependencies = defaults) {
  const data = await load(deps), maps = indexes(data), today = kinshasaDay();
  const clubs = data.clubs.map(club=>{const entente=maps.ententes.get(clean(club.id_entente)),ligueId=clean(entente?.id_ligue)||clean(club.id_ligue_historique);return {id:clean(club.id_club),label:clean(club.nom_club),ententeId:clean(club.id_entente),ententeLabel:clean(entente?.nom_entente),ligueId,ligueLabel:clean(maps.ligues.get(ligueId)?.nom_ligue)}}).filter(club=>club.id&&allowed(scope,club));
  const clubIds = new Set(clubs.map(club => club.id));
  const rows: Array<{ athleteId: string; seasonId: string; clubId: string; sexId: string; valid: boolean; saison: string; dateDelivrance: string; athleteNom: string }> = [];
  const affiliationValidity = new Map<SheetRow, boolean>();
  const isActive = (affiliation: SheetRow) => {
    if (!affiliationValidity.has(affiliation)) affiliationValidity.set(affiliation, activeAffiliation(affiliation, today));
    return affiliationValidity.get(affiliation)!;
  };
  let unresolved = 0;
  // Records, not holders or lifelong numbers. Aggregate only after authorisation.
  const kpiSeasons = new Map<string, {seasonId:string;total:number;hommes:number;femmes:number;actives:number;nonActives:number}>();
  for (const licence of data.licences) {
    const affiliation = maps.affiliations.get(clean(licence.id_affiliation_athlete)) || {}, place = territory(affiliation, maps);
    if (!allowed(scope, place)) continue;
    const athleteId = clean(licence.id_athlete), seasonId = clean(licence.id_saison);
    const kpi = kpiSeasons.get(seasonId) || {seasonId,total:0,hommes:0,femmes:0,actives:0,nonActives:0};
    kpi.total++;
    const sex = clean(maps.athletes.get(athleteId)?.id_sexe);
    if (sex === "SEX001") kpi.hommes++;
    if (sex === "SEX002") kpi.femmes++;
    if (clean(licence.id_statut_licence) === "STL001") kpi.actives++; else kpi.nonActives++;
    kpiSeasons.set(seasonId, kpi);
    rows.push({ athleteId, seasonId, clubId: place.clubId, sexId: clean(maps.athletes.get(athleteId)?.id_sexe), valid: clean(licence.id_statut_licence) === "STL001" && clean(affiliation.id_athlete) === athleteId && isActive(affiliation), saison: maps.seasons.get(seasonId) || seasonId, dateDelivrance: clean(licence.date_delivrance), athleteNom: clean(maps.athletes.get(athleteId)?.nom_complet) || athleteId });
    // Count unresolved licences before deduplication, as in the full reader.
    if (!clubIds.has(place.clubId)) unresolved++;
  }
  // Preserve the full reader's priority and stable ties: they select the first
  // licence per athlete/season and determine the order of the output groups.
  rows.sort((a, b) => seasonCollator.compare(b.saison, a.saison) || b.dateDelivrance.localeCompare(a.dateDelivrance) || nameCollator.compare(a.athleteNom, b.athleteNom));
  const groups = new Map<string, {clubId:string;seasonId:string;total:number;hommes:number;femmes:number;actives:number;nonActives:number}>();
  const seen = new Set<string>();
  for (const row of rows) {
    const personSeason = JSON.stringify([row.athleteId,row.seasonId]);
    if (seen.has(personSeason)) continue;
    seen.add(personSeason);
    const key = JSON.stringify([row.clubId,row.seasonId]);
    const group = groups.get(key) || {clubId:row.clubId,seasonId:row.seasonId,total:0,hommes:0,femmes:0,actives:0,nonActives:0};
    group.total++; if(row.sexId==="SEX001")group.hommes++; if(row.sexId==="SEX002")group.femmes++;
    if(row.valid)group.actives++;else group.nonActives++;
    groups.set(key,group);
  }
  const seasons = [...maps.seasons].map(([id, label]) => ({ id, label })).sort((a, b) => seasonCollator.compare(b.label, a.label));
  for (const seasonId of kpiSeasons.keys()) if (seasonId && !seasons.some(s => s.id === seasonId)) seasons.push({id:seasonId,label:`Saison non référencée (${seasonId})`});
  return {clubs,seasons,summary:[...groups.values()],unresolved,kpiSeasons:[...kpiSeasons.values()]};
}

export async function getAthleteLicenceEligibility(query: EligibilityQuery, scope: AccessScope, deps: Dependencies = defaults) {
  const data = await load(deps), maps = indexes(data);
  if (!maps.seasons.has(query.seasonId)) throw new LicenceError("SAISON_INTROUVABLE", "La saison sélectionnée n’existe pas.", 404, { id_saison: "Saison inconnue." });
  const today = kinshasaDay();
  const selected = data.affiliations.filter((row) => query.mode === "ATHLETE" ? clean(row.id_athlete) === query.athleteId : clean(row.id_equipe) === query.teamId);
  const selectedAthletes = new Set(selected.map((row) => clean(row.id_athlete)));
  const activeCounts = new Map<string, number>();
  // Count all affiliations of these athletes, including those in other teams.
  // Restricting this count to the selected team would hide duplicate actives.
  for (const row of data.affiliations) {
    const athleteId = clean(row.id_athlete);
    if (selectedAthletes.has(athleteId) && activeAffiliation(row, today)) activeCounts.set(athleteId, (activeCounts.get(athleteId) || 0) + 1);
  }
  const candidates = selected.filter((row) => activeAffiliation(row, today) && activeCounts.get(clean(row.id_athlete)) === 1).map((affiliation) => {
    const athleteId = clean(affiliation.id_athlete), athlete = maps.athletes.get(athleteId), place = territory(affiliation, maps), existing = data.licences.find((row) => clean(row.id_athlete) === athleteId && clean(row.id_saison) === query.seasonId), previous = data.licences.filter((row) => clean(row.id_athlete) === athleteId && clean(row.numero_licence)).sort((a, b) => clean(b.date_delivrance).localeCompare(clean(a.date_delivrance)))[0];
    return { affiliationId: clean(affiliation.id_affiliation_athlete), athleteId, athleteNom: clean(athlete?.nom_complet) || athleteId, sexId: clean(athlete?.id_sexe), sexe: maps.sexes.get(clean(athlete?.id_sexe)) || clean(athlete?.id_sexe), teamId: place.teamId, teamName: clean(place.team?.nom_equipe) || place.teamId, clubName: clean(place.club?.nom_club) || place.clubId, affiliationStatusId: clean(affiliation.id_statut_affiliation), alreadyLicensed: !!existing, existingLicence: existing ? view(existing, maps, today) : null, previousNumber: permanentNumber(data.licences, athleteId), previousSeason: maps.seasons.get(clean(previous?.id_saison)) || clean(previous?.id_saison), situation: existing ? "Déjà renouvelée" : previous ? "Renouvelable" : "Première licence requise", ententeId: place.ententeId, ligueId: place.ligueId };
  }).filter((item) => maps.athletes.has(item.athleteId) && maps.teams.has(item.teamId) && allowed(scope, item));
  return { candidates };
}

function commandSource(body: unknown) { return body && typeof body === "object" ? body as Record<string, unknown> : {}; }
function validateAdmin(input: Record<string, unknown>, data: Awaited<ReturnType<typeof load>>) {
  const date = clean(input.date_delivrance), status = clean(input.id_statut_licence), fields: Record<string, string> = {};
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date.startsWith("1900-") || (() => { try { return formatDateForSheet(date) !== date } catch { return true } })()) fields.date_delivrance = "Date de délivrance invalide.";
  if (!data.statuses.some((row) => clean(row.id_statut_licence) === status)) fields.id_statut_licence = "Statut de licence inconnu.";
  if (status === "STL099" && !clean(input.observations)) fields.observations = "Une observation est obligatoire pour le statut AUTRE.";
  if (Object.keys(fields).length) throw new LicenceError("VALIDATION", "Veuillez corriger les champs indiqués.", 400, fields);
}

export const generateLicenceId: IdFactory = ({ seasonLabel, existing, offset }) => {
  const year = seasonLabel.match(/\b(19|20)\d{2}\b/)?.[0] || String(new Date().getFullYear());
  const pattern = new RegExp(`^BKB-LIC-${year}-(\\d{6})$`);
  const highest = Math.max(0, ...existing.map((row) => clean(row.id_licence).match(pattern)).filter((match): match is RegExpMatchArray => Boolean(match)).map((match) => Number(match[1])).filter(Number.isFinite));
  return `BKB-LIC-${year}-${String(highest + offset + 1).padStart(6, "0")}`;
};

async function renewUnlocked(body: unknown, deps: Dependencies = defaults, makeId: IdFactory = generateLicenceId) {
  const source = commandSource(body), input: Record<string, unknown> = { ...source, id_statut_licence: clean(source.id_statut_licence) || "STL001" }, mode = clean(input.mode), seasonId = clean(input.id_saison), data = await load(deps, true), maps = indexes(data);
  if (!maps.seasons.has(seasonId)) throw new LicenceError("SAISON_INTROUVABLE", "La saison sélectionnée n’existe pas.", 404, { id_saison: "Saison inconnue." });
  validateAdmin(input, data);
  const affiliationIds = mode === "ATHLETE" ? [clean(input.id_affiliation_athlete)] : Array.isArray(input.id_affiliations_athletes) ? [...new Set(input.id_affiliations_athletes.map(clean).filter(Boolean))] : [];
  if (!affiliationIds.length || !["ATHLETE", "EQUIPE"].includes(mode)) throw new LicenceError("COMMANDE_INVALIDE", "Sélectionnez au moins une affiliation admissible.", 400);
  const expectedTeamId = clean(input.id_equipe), expectedAthleteId = clean(input.id_athlete), selected: SheetRow[] = [], selectedAthletes = new Set<string>();
  for (const id of affiliationIds) {
    const affiliation = maps.affiliations.get(id);
    if (!affiliation || !maps.athletes.has(clean(affiliation.id_athlete)) || !maps.teams.has(clean(affiliation.id_equipe))) throw new LicenceError("AFFILIATION_INADMISSIBLE", `L’affiliation ${id} n’est pas admissible.`, 404);
    if (expectedTeamId && clean(affiliation.id_equipe) !== expectedTeamId) throw new LicenceError("EQUIPE_INCOHERENTE", "Une affiliation sélectionnée appartient à une autre équipe.", 409);
    const athleteId = clean(affiliation.id_athlete);
    if (mode === "ATHLETE" && expectedAthleteId && athleteId !== expectedAthleteId) throw new LicenceError("ATHLETE_INCOHERENT", "L’affiliation sélectionnée appartient à un autre athlète.", 409);
    if (selectedAthletes.has(athleteId)) throw new LicenceError("ATHLETE_DUPLIQUE", "Un athlète ne peut être sélectionné qu’une seule fois dans le même lot.", 409);
    if (data.licences.some((row) => clean(row.id_athlete) === athleteId && clean(row.id_saison) === seasonId)) {
      throw new LicenceError("LICENCE_EXISTANTE", "Cet athlète possède déjà une licence pour cette saison.", 409);
    }
    if (!activeAffiliation(affiliation) || data.affiliations.filter(row => clean(row.id_athlete) === athleteId && activeAffiliation(row)).length !== 1) throw new LicenceError("AFFILIATION_INACTIVE", "Une affiliation active unique et en cours est requise.", 409);
    if (clean(input.date_delivrance) < formatDateForSheet(clean(affiliation.date_debut)) || clean(input.date_delivrance) > kinshasaDay()) throw new LicenceError("DATE_HORS_AFFILIATION", "La délivrance doit se situer entre le début de l’affiliation active et aujourd’hui.", 400, { date_delivrance: "Date hors de la période admissible." });
    selectedAthletes.add(athleteId);
    selected.push(affiliation);
  }
  if (mode === "ATHLETE" && !permanentNumber(data.licences, clean(selected[0]?.id_athlete), clean(input.numero_licence))) throw new LicenceError("NUMERO_REQUIS", "Le numéro officiel est obligatoire pour une première licence.", 400, { numero_licence: "Saisissez le numéro officiel." });
  if (!selected.length) throw new LicenceError("AUCUNE_LICENCE_A_CREER", "Tous les athlètes sélectionnés possèdent déjà une licence pour cette saison.", 409);
  const seasonLabel = maps.seasons.get(seasonId)!, values = selected.map((affiliation, offset) => { const athleteId = clean(affiliation.id_athlete), previous = data.licences.filter((row) => clean(row.id_athlete) === athleteId && clean(row.numero_licence)).sort((a, b) => clean(b.date_delivrance).localeCompare(clean(a.date_delivrance)))[0]; return { id_licence: makeId({ seasonLabel, existing: data.licences, offset }), id_athlete: athleteId, id_saison: seasonId, id_affiliation_athlete: clean(affiliation.id_affiliation_athlete), numero_licence: permanentNumber(data.licences, athleteId, mode === "ATHLETE" ? clean(input.numero_licence) : ""), date_delivrance: clean(input.date_delivrance), id_statut_licence: clean(input.id_statut_licence), observations: clean(input.observations) }; });
  if (mode === "EQUIPE" && values.some((row) => !row.numero_licence)) throw new LicenceError("PREMIERE_LICENCE_REQUISE", "Une première licence doit être enregistrée individuellement.", 409);
  await deps.upsertRows({ block: "licences", rows: values.map((row) => ({ sheet: "ATHLETE_LICENCES", idHeader: "id_licence", expected: null, values: row })) });
  const confirmed = await deps.readRows({block:"licences",sheet:"ATHLETE_LICENCES",range:"A:H",fresh:true});
  if (!values.every(value => confirmed.filter(row => clean(row.id_athlete) === value.id_athlete && clean(row.id_saison) === value.id_saison).length === 1 && confirmed.some(row => Object.entries(value).every(([key,text])=>clean(row[key])===text)))) throw new LicenceError("CONFIRMATION_INDISPONIBLE", "Vérifiez l’historique avant de réessayer : la confirmation d’enregistrement est indisponible.", 503);
  return values;
}

export async function updateAthleteLicence(id: string, body: unknown, deps: Dependencies = defaults) {
  const licenceId = clean(id), input = commandSource(body), data = await load(deps), maps = indexes(data), existing = data.licences.find((row) => clean(row.id_licence) === licenceId);
  if (!existing) throw new LicenceError("LICENCE_INTROUVABLE", "La licence demandée n’existe pas.", 404);
  const affiliation = maps.affiliations.get(clean(existing.id_affiliation_athlete));
  if (!affiliation || clean(affiliation.id_athlete) !== clean(existing.id_athlete)) throw new LicenceError("RELATION_INCOHERENTE", "La licence n’est plus liée à une affiliation cohérente.", 409);
  validateAdmin(input, data);
  if (clean(input.id_statut_licence) === "STL001" && clean(existing.id_statut_licence) !== "STL001" && !activeAffiliation(affiliation)) throw new LicenceError("AFFILIATION_INACTIVE", "Une affiliation active est requise pour réactiver la licence.", 409);
  const values = { ...existing, id_licence: licenceId, id_athlete: clean(existing.id_athlete), id_saison: clean(existing.id_saison), id_affiliation_athlete: clean(existing.id_affiliation_athlete), numero_licence: permanentNumber(data.licences, clean(existing.id_athlete), clean(input.numero_licence)), date_delivrance: clean(input.date_delivrance), id_statut_licence: clean(input.id_statut_licence), observations: clean(input.observations) };
  await deps.upsertRows({ block: "licences", rows: [{ sheet: "ATHLETE_LICENCES", idHeader: "id_licence", values }] });
  return values;
}

let mutationQueue: Promise<unknown> = Promise.resolve();
export function renewAthleteLicences(body: unknown, deps: Dependencies = defaults, makeId: IdFactory = generateLicenceId) {
  const operation = mutationQueue.then(()=>renewUnlocked(body,deps,makeId));
  mutationQueue = operation.catch(()=>undefined);
  return operation;
}
