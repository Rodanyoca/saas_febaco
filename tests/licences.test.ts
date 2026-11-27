import assert from "node:assert/strict";
import test from "node:test";
import { athleteLicenceOptions, athleteLicenceClubSummary, generateLicenceId, getAthleteLicenceEligibility, listAthleteLicences, renewAthleteLicences, updateAthleteLicence, LicenceError } from "../lib/licences";
import type { SheetRow } from "../lib/google-sheets";

const base: Record<string, SheetRow[]> = {
  ATHLETE_LICENCES: [],
  ATHLETE_AFFILIATIONS: [
    { id_affiliation_athlete: "AFA-1", id_athlete: "ATH-1", id_equipe: "EQ-1", date_debut: "2026-01-01", date_fin: "", id_statut_affiliation: "SAF001" },
    { id_affiliation_athlete: "AFA-2", id_athlete: "ATH-2", id_equipe: "EQ-1", date_debut: "2026-01-01", date_fin: "", id_statut_affiliation: "SAF001" },
    { id_affiliation_athlete: "AFA-3", id_athlete: "ATH-3", id_equipe: "EQ-2", date_debut: "2026-01-01", date_fin: "", id_statut_affiliation: "SAF001" },
  ],
  ATHLETES: [{ id_athlete: "ATH-1", nom_complet: "Alice", id_sexe: "SEX002" }, { id_athlete: "ATH-2", nom_complet: "Béatrice", id_sexe: "SEX002" }, { id_athlete: "ATH-3", nom_complet: "Charles", id_sexe: "SEX001" }],
  EQUIPES: [{ id_equipe: "EQ-1", nom_equipe: "Matonge", id_club: "CL-1" }, { id_equipe: "EQ-2", nom_equipe: "Terreur", id_club: "CL-2" }],
  CLUBS: [{ id_club: "CL-1", nom_club: "Matonge", id_entente: "ENT-1" }, { id_club: "CL-2", nom_club: "Terreur", id_entente: "ENT-2" }],
  ENTENTES: [{ id_entente: "ENT-1", nom_entente: "Entente 1", id_ligue: "LIG-1" }, { id_entente: "ENT-2", nom_entente: "Entente 2", id_ligue: "LIG-2" }],
  LIGUES: [{ id_ligue: "LIG-1", nom_ligue: "Ligue 1" }, { id_ligue: "LIG-2", nom_ligue: "Ligue 2" }],
  SEXES: [{ id_sexe: "SEX001", nom_sexe: "MASCULIN" }, { id_sexe: "SEX002", nom_sexe: "FEMININ" }],
  SAISON: [{ id_saison: "SAI006", nom_saison: "2026" }],
  STATUT_LICENCE: [{ id_statut_licence: "STL001", nom_statut_licence: "ACTIVE" }, { id_statut_licence: "STL002", nom_statut_licence: "EXPIREE" }, { id_statut_licence: "STL003", nom_statut_licence: "SUSPENDUE" }, { id_statut_licence: "STL004", nom_statut_licence: "CLOTUREE" }],
};

function fixture(overrides: Record<string, SheetRow[]> = {}) {
  const sheets = structuredClone({ ...base, ...overrides }), batches: Array<Array<{ sheet: string; values: Record<string, string> }>> = [], upserts: unknown[] = [];
  return { deps: { readRows: async ({ sheet }: { sheet: string }) => sheets[sheet] || [], appendRows: async ({ rows }: { rows: Array<{ sheet: string; values: Record<string, string> }> }) => { batches.push(rows); }, upsertRows: async (args: any) => { if(args.rows.every((row:any)=>row.expected===null)){batches.push(args.rows); for(const row of args.rows)sheets.ATHLETE_LICENCES.push(row.values)}else upserts.push(args); } } as never, batches, upserts };
}

test("liste les licences enrichies et applique le scope territorial", async () => {
  const setup = fixture({ ATHLETE_LICENCES: [
    { id_licence: "LIC-1", id_athlete: "ATH-1", id_saison: "SAI006", id_affiliation_athlete: "AFA-1", numero_licence: "100", date_delivrance: "2026-01-02", id_statut_licence: "STL001" },
    { id_licence: "LIC-2", id_athlete: "ATH-3", id_saison: "SAI006", id_affiliation_athlete: "AFA-3", numero_licence: "200", date_delivrance: "2026-01-02", id_statut_licence: "STL001" },
  ] });
  const result = await listAthleteLicences({}, { role: "ligue", ligueId: "LIG-1" }, setup.deps);
  assert.deepEqual(result.licences.map((item) => item.id), ["LIC-1"]);
  assert.equal(result.licences[0].athleteNom, "Alice"); assert.equal(result.licences[0].equipeNom, "Matonge"); assert.equal(result.licences[0].statut, "ACTIVE");
});

test("génère un identifiant de licence séquentiel pour la saison", () => {
  assert.equal(generateLicenceId({ seasonLabel: "2026", existing: [{ id_licence: "BKB-LIC-2026-000004" }, { id_licence: "BKB-LIC-2025-000099" }], offset: 0 }), "BKB-LIC-2026-000005");
  assert.equal(generateLicenceId({ seasonLabel: "2026", existing: [{ id_licence: "BKB-LIC-2026-000004" }], offset: 1 }), "BKB-LIC-2026-000006");
});

test("l'éligibilité équipe garde visibles les athlètes déjà licenciés", async () => {
  const setup = fixture({ ATHLETE_LICENCES: [{ id_licence: "LIC-1", id_athlete: "ATH-1", id_saison: "SAI006", id_affiliation_athlete: "AFA-1" }] });
  const result = await getAthleteLicenceEligibility({ mode: "EQUIPE", seasonId: "SAI006", teamId: "EQ-1" }, { role: "federal" }, setup.deps);
  assert.equal(result.candidates.length, 2);
  assert.equal(result.candidates.find((item) => item.athleteId === "ATH-1")?.alreadyLicensed, true);
  assert.equal(result.candidates.find((item) => item.athleteId === "ATH-2")?.alreadyLicensed, false);
});

test("Seule l’affiliation active est admissible", async () => {
  const setup = fixture({
    ATHLETE_AFFILIATIONS: [
      { id_affiliation_athlete: "AFA-009231", id_athlete: "ATH19240", id_equipe: "EQ-1", date_debut: "2024-01-01", date_fin: "", id_statut_affiliation: "SAF001" },
      { id_affiliation_athlete: "AFA-012277", id_athlete: "ATH19240", id_equipe: "EQ-2", date_debut: "2025-01-01", date_fin: "2025-12-31", id_statut_affiliation: "SAF002" },
    ],
    ATHLETES: [{ id_athlete: "ATH19240", nom_complet: "Athlète 19240", id_sexe: "SEX001" }],
  });
  const first = await getAthleteLicenceEligibility({ mode: "EQUIPE", seasonId: "SAI006", teamId: "EQ-1" }, { role: "federal" }, setup.deps);
  const second = await getAthleteLicenceEligibility({ mode: "EQUIPE", seasonId: "SAI006", teamId: "EQ-2" }, { role: "federal" }, setup.deps);
  assert.deepEqual(first.candidates.map((item) => item.affiliationId), ["AFA-009231"]);
  assert.deepEqual(second.candidates.map((item) => item.affiliationId), []);

  const created = await renewAthleteLicences({ mode: "ATHLETE", id_saison: "SAI006", id_equipe: "EQ-1", id_affiliation_athlete: "AFA-009231", numero_licence: "19240", date_delivrance: "2026-09-13", id_statut_licence: "STL001" }, setup.deps, () => "BKB-LIC-2026-019240");
  assert.equal(created[0].id_affiliation_athlete, "AFA-009231");
  assert.deepEqual(setup.batches[0][0].values.id_affiliation_athlete, "AFA-009231");
});

test("renouvelle individuellement depuis une affiliation réelle", async () => {
  const setup = fixture();
  const created = await renewAthleteLicences({ mode: "ATHLETE", id_saison: "SAI006", id_affiliation_athlete: "AFA-1", numero_licence: "100", date_delivrance: "2026-09-13", id_statut_licence: "STL001", observations: "" }, setup.deps, () => "BKB-LIC-2026-000001");
  assert.equal(created.length, 1); assert.equal(setup.batches.length, 1);
  assert.deepEqual(setup.batches[0][0].values, { id_licence: "BKB-LIC-2026-000001", id_athlete: "ATH-1", id_saison: "SAI006", id_affiliation_athlete: "AFA-1", numero_licence: "100", date_delivrance: "2026-09-13", id_statut_licence: "STL001", observations: "" });
});

test("refuse le doublon athlète et saison sans écriture", async () => {
  const setup = fixture({ ATHLETE_LICENCES: [{ id_licence: "LIC-1", id_athlete: "ATH-1", id_saison: "SAI006" }] });
  await assert.rejects(renewAthleteLicences({ mode: "ATHLETE", id_saison: "SAI006", id_affiliation_athlete: "AFA-1", date_delivrance: "2026-09-13", id_statut_licence: "STL001" }, setup.deps, () => "X"), (error: unknown) => error instanceof LicenceError && error.status === 409);
  assert.equal(setup.batches.length, 0);
});

test("refuse une affiliation terminée, future ou expirée", async () => {
  for (const affiliation of [
    { ...base.ATHLETE_AFFILIATIONS[0], id_statut_affiliation: "SAF002" },
    { ...base.ATHLETE_AFFILIATIONS[0], date_debut: "2099-01-01" },
    { ...base.ATHLETE_AFFILIATIONS[0], date_fin: "2025-12-31" },
  ]) {
    const setup = fixture({ ATHLETE_AFFILIATIONS: [affiliation] });
    const eligible = await getAthleteLicenceEligibility({ mode: "EQUIPE", seasonId: "SAI006", teamId: "EQ-1" }, { role: "federal" }, setup.deps);
    assert.deepEqual(eligible.candidates.map((item) => item.affiliationId), []);
    await assert.rejects(renewAthleteLicences({mode:"ATHLETE",id_saison:"SAI006",id_affiliation_athlete:"AFA-1",numero_licence:"100",date_delivrance:"2026-09-13"},setup.deps), (error: unknown)=>error instanceof LicenceError && error.code === "AFFILIATION_INACTIVE");
    assert.equal(setup.batches.length,0);
  }
});

test("distingue deux affiliations du même athlète dans la même équipe et refuse leur double sélection", async () => {
  const setup = fixture({ ATHLETE_AFFILIATIONS: [
    { ...base.ATHLETE_AFFILIATIONS[0], id_affiliation_athlete: "AFA-OLD", date_fin: "2025-12-31", id_statut_affiliation: "SAF002" },
    { ...base.ATHLETE_AFFILIATIONS[0], id_affiliation_athlete: "AFA-NEW", date_debut: "2026-01-01" },
  ] });
  const eligible = await getAthleteLicenceEligibility({ mode: "EQUIPE", seasonId: "SAI006", teamId: "EQ-1" }, { role: "federal" }, setup.deps);
  assert.deepEqual(eligible.candidates.map((item) => item.affiliationId), ["AFA-NEW"]);
  await assert.rejects(renewAthleteLicences({ mode: "EQUIPE", id_saison: "SAI006", id_equipe: "EQ-1", id_affiliations_athletes: ["AFA-OLD", "AFA-NEW"], date_delivrance: "2026-09-13" }, setup.deps), (error: unknown) => error instanceof LicenceError && error.code === "AFFILIATION_INACTIVE");
  assert.equal(setup.batches.length, 0);
});

test("exclut les affiliations dont l'athlète ou l'équipe n'existe pas", async () => {
  const setup = fixture({ ATHLETE_AFFILIATIONS: [
    { id_affiliation_athlete: "AFA-NO-ATHLETE", id_athlete: "ATH-404", id_equipe: "EQ-1" },
    { id_affiliation_athlete: "AFA-NO-TEAM", id_athlete: "ATH-1", id_equipe: "EQ-404" },
  ] });
  const result = await getAthleteLicenceEligibility({ mode: "ATHLETE", seasonId: "SAI006", athleteId: "ATH-1" }, { role: "federal" }, setup.deps);
  assert.deepEqual(result.candidates, []);
});

test("refuse une affiliation incohérente avec l'équipe ou l'athlète annoncés", async () => {
  const setup = fixture();
  await assert.rejects(renewAthleteLicences({ mode: "ATHLETE", id_saison: "SAI006", id_equipe: "EQ-2", id_athlete: "ATH-1", id_affiliation_athlete: "AFA-1", numero_licence: "100", date_delivrance: "2026-09-13" }, setup.deps), (error: unknown) => error instanceof LicenceError && error.code === "EQUIPE_INCOHERENTE");
  await assert.rejects(renewAthleteLicences({ mode: "ATHLETE", id_saison: "SAI006", id_equipe: "EQ-1", id_athlete: "ATH-2", id_affiliation_athlete: "AFA-1", numero_licence: "100", date_delivrance: "2026-09-13" }, setup.deps), (error: unknown) => error instanceof LicenceError && error.code === "ATHLETE_INCOHERENT");
  assert.equal(setup.batches.length, 0);
});

test("exige une observation pour le statut AUTRE", async () => {
  const setup = fixture({ STATUT_LICENCE: [...base.STATUT_LICENCE, { id_statut_licence: "STL099", nom_statut_licence: "AUTRE" }] });
  await assert.rejects(renewAthleteLicences({ mode: "ATHLETE", id_saison: "SAI006", id_affiliation_athlete: "AFA-1", date_delivrance: "2026-09-13", id_statut_licence: "STL099", observations: "" }, setup.deps, () => "X"), (error: unknown) => error instanceof LicenceError && !!error.fields.observations);
});

test("valide tout le lot équipe avant une écriture atomique", async () => {
  const setup = fixture();
  await assert.rejects(renewAthleteLicences({ mode: "EQUIPE", id_saison: "SAI006", id_equipe: "EQ-1", id_affiliations_athletes: ["AFA-1", "AFA-3"], date_delivrance: "2026-09-13", id_statut_licence: "STL001" }, setup.deps, () => "X"), /équipe/i);
  assert.equal(setup.batches.length, 0);
});

test("crée plusieurs licences dans un seul lot", async () => {
  const setup = fixture({ ATHLETE_LICENCES: [{ id_licence: "OLD-1", id_athlete: "ATH-1", id_saison: "SAI005", numero_licence: "100" }, { id_licence: "OLD-2", id_athlete: "ATH-2", id_saison: "SAI005", numero_licence: "200" }] }); let sequence = 0;
  const created = await renewAthleteLicences({ mode: "EQUIPE", id_saison: "SAI006", id_equipe: "EQ-1", id_affiliations_athletes: ["AFA-1", "AFA-2"], date_delivrance: "2026-09-13", id_statut_licence: "STL001" }, setup.deps, () => `LIC-${++sequence}`);
  assert.equal(created.length, 2); assert.equal(setup.batches.length, 1); assert.equal(setup.batches[0].length, 2);
});

test("refuse atomiquement un lot contenant un athlète déjà licencié", async () => {
  const setup = fixture({ ATHLETE_LICENCES: [{ id_licence: "LIC-OLD", id_athlete: "ATH-1", id_saison: "SAI006", numero_licence: "100" }, { id_licence: "LIC-PREV", id_athlete: "ATH-2", id_saison: "SAI005", numero_licence: "200" }] });
  await assert.rejects(renewAthleteLicences({ mode: "EQUIPE", id_saison: "SAI006", id_equipe: "EQ-1", id_affiliations_athletes: ["AFA-1", "AFA-2"], date_delivrance: "2026-09-13", id_statut_licence: "STL001" }, setup.deps, () => "LIC-NEW"), (error: unknown) => error instanceof LicenceError && error.code === "LICENCE_EXISTANTE");
  assert.equal(setup.batches.length, 0);
});

test("recherche aussi par numéro officiel", async () => {
  const setup = fixture({ ATHLETE_LICENCES: [{ id_licence: "LIC-1", id_athlete: "ATH-1", id_saison: "SAI006", id_affiliation_athlete: "AFA-1", numero_licence: "FEB-7788", id_statut_licence: "STL001" }] });
  const result = await listAthleteLicences({ search: "7788" }, { role: "federal" }, setup.deps);
  assert.equal(result.licences.length, 1);
});

test("classe les licences de la saison la plus récente à la plus ancienne", async () => {
  const setup = fixture({
    SAISON: [{ id_saison: "SAI005", nom_saison: "2025" }, { id_saison: "SAI006", nom_saison: "2026" }],
    ATHLETE_LICENCES: [
      { id_licence: "LIC-OLD", id_athlete: "ATH-1", id_saison: "SAI005", id_affiliation_athlete: "AFA-1", date_delivrance: "2025-01-01", id_statut_licence: "STL001" },
      { id_licence: "LIC-NEW", id_athlete: "ATH-2", id_saison: "SAI006", id_affiliation_athlete: "AFA-2", date_delivrance: "2026-01-01", id_statut_licence: "STL001" },
    ],
  });
  const result = await listAthleteLicences({}, { role: "federal" }, setup.deps);
  assert.deepEqual(result.licences.map((item) => item.id), ["LIC-NEW", "LIC-OLD"]);
});

test("refuse les dates fictives de 1900", async () => {
  const setup = fixture();
  await assert.rejects(renewAthleteLicences({ mode: "ATHLETE", id_saison: "SAI006", id_affiliation_athlete: "AFA-1", numero_licence: "100", date_delivrance: "1900-01-01", id_statut_licence: "STL001" }, setup.deps), (error: unknown) => error instanceof LicenceError && !!error.fields.date_delivrance);
  assert.equal(setup.batches.length, 0);
});

test("le PUT conserve les relations et ne modifie que les champs administratifs", async () => {
  const setup = fixture({ ATHLETE_LICENCES: [{ id_licence: "LIC-1", id_athlete: "ATH-1", id_saison: "SAI006", id_affiliation_athlete: "AFA-1", numero_licence: "100", id_statut_licence: "STL001" }] });
  await updateAthleteLicence("LIC-1", { id_athlete: "ATH-3", numero_licence: "100", date_delivrance: "2026-09-13", id_statut_licence: "STL003", observations: "Suspendue" }, setup.deps);
  const values = (setup.upserts[0] as { rows: Array<{ values: SheetRow }> }).rows[0].values;
  assert.equal(values.id_licence, "LIC-1"); assert.equal(values.id_athlete, "ATH-1"); assert.equal(values.id_saison, "SAI006"); assert.equal(values.numero_licence, "100");
});

test("calcule la synthèse sans doubler un athlète dans la même saison", async () => {
  const setup = fixture({ ATHLETE_LICENCES: [
    { id_licence: "LIC-1", id_athlete: "ATH-1", id_saison: "SAI006", id_affiliation_athlete: "AFA-1", id_statut_licence: "STL001" },
    { id_licence: "LIC-2", id_athlete: "ATH-1", id_saison: "SAI006", id_affiliation_athlete: "AFA-1", id_statut_licence: "STL001" },
    { id_licence: "LIC-3", id_athlete: "ATH-3", id_saison: "SAI006", id_affiliation_athlete: "AFA-3", id_statut_licence: "STL002" },
  ] });
  const result = await listAthleteLicences({ seasonId: "SAI006" }, { role: "federal" }, setup.deps);
  assert.deepEqual(result.summary, { total: 2, hommes: 1, femmes: 1, actives: 1, nonActives: 1 });
  assert.equal(result.licences[0].ligueNom.length > 0, true);
});

test("refuse une première licence sans numéro officiel", async () => {
  const setup = fixture();
  await assert.rejects(renewAthleteLicences({ mode: "ATHLETE", id_saison: "SAI006", id_affiliation_athlete: "AFA-1", numero_licence: "", date_delivrance: "2026-09-13", id_statut_licence: "STL001" }, setup.deps), (error: unknown) => error instanceof LicenceError && !!error.fields.numero_licence);
  assert.equal(setup.batches.length, 0);
});

test("le renouvellement collectif reprend le numéro antérieur et conserve l'historique", async () => {
  const setup = fixture({ ATHLETE_LICENCES: [
    { id_licence: "OLD-1", id_athlete: "ATH-1", id_saison: "SAI005", id_affiliation_athlete: "AFA-1", numero_licence: "100" },
    { id_licence: "OLD-2", id_athlete: "ATH-2", id_saison: "SAI005", id_affiliation_athlete: "AFA-2", numero_licence: "200" },
  ] });
  const created = await renewAthleteLicences({ mode: "EQUIPE", id_saison: "SAI006", id_equipe: "EQ-1", id_affiliations_athletes: ["AFA-1", "AFA-2"], date_delivrance: "2026-09-13", id_statut_licence: "STL001" }, setup.deps, ({ offset }) => `NEW-${offset}`);
  assert.deepEqual(created.map((row) => row.numero_licence), ["100", "200"]);
  assert.equal(setup.batches[0].length, 2);
});

test("une licence de la même saison sur une ancienne affiliation bloque la création", async()=>{
 const setup=fixture({ATHLETE_LICENCES:[{id_licence:"OLD",id_athlete:"ATH-1",id_saison:"SAI006",id_affiliation_athlete:"AFA-OLD",numero_licence:"00100",id_statut_licence:"STL002"}]});
 await assert.rejects(renewAthleteLicences({mode:"ATHLETE",id_saison:"SAI006",id_affiliation_athlete:"AFA-1",numero_licence:"00100",date_delivrance:"2026-09-13"},setup.deps), (e:unknown)=>e instanceof LicenceError&&e.code==="LICENCE_EXISTANTE");
 assert.equal(setup.batches.length,0);
});
test("le numéro à vie est repris automatiquement, zéros compris, et ne peut être remplacé",async()=>{
 const history={id_licence:"OLD",id_athlete:"ATH-1",id_saison:"SAI005",numero_licence:"00100"};
 const setup=fixture({ATHLETE_LICENCES:[history]});
 const body={mode:"ATHLETE",id_saison:"SAI006",id_affiliation_athlete:"AFA-1",date_delivrance:"2026-09-13"};
 await assert.rejects(renewAthleteLicences({...body,numero_licence:"100"},setup.deps), (e:unknown)=>e instanceof LicenceError&&e.code==="NUMERO_IMMUABLE");
 assert.equal((await renewAthleteLicences(body,setup.deps))[0].numero_licence,"00100");
 assert.equal(setup.batches[0][0].sheet,"ATHLETE_LICENCES");
});
test("un numéro partagé avec une autre identité et une date impossible sont refusés",async()=>{
 const setup=fixture({ATHLETE_LICENCES:[{id_licence:"OTHER",id_athlete:"ATH-3",id_saison:"SAI005",numero_licence:"00100"}]});
 const body={mode:"ATHLETE",id_saison:"SAI006",id_affiliation_athlete:"AFA-1",numero_licence:"00100",date_delivrance:"2026-09-13"};
 await assert.rejects(renewAthleteLicences(body,setup.deps), (e:unknown)=>e instanceof LicenceError&&e.code==="NUMERO_PARTAGE");
 await assert.rejects(renewAthleteLicences({...body,date_delivrance:"2026-02-30"},setup.deps), (e:unknown)=>e instanceof LicenceError&&!!e.fields.date_delivrance);
 assert.equal(setup.batches.length,0);
});
test("deux soumissions concurrentes locales créent une seule ligne confirmée",async()=>{
 const setup=fixture();const body={mode:"ATHLETE",id_saison:"SAI006",id_affiliation_athlete:"AFA-1",numero_licence:"00100",date_delivrance:"2026-09-13"};
 const results=await Promise.allSettled([renewAthleteLicences(body,setup.deps),renewAthleteLicences(body,setup.deps)]);
 assert.equal(results.filter(r=>r.status==="fulfilled").length,1);assert.equal(setup.batches.length,1);
});
test("une réponse d’écriture non confirmée ne produit pas de succès",async()=>{
 const setup=fixture();const deps={...(setup.deps as any),upsertRows:async()=>{}};
 await assert.rejects(renewAthleteLicences({mode:"ATHLETE",id_saison:"SAI006",id_affiliation_athlete:"AFA-1",numero_licence:"00100",date_delivrance:"2026-09-13"},deps), (e:unknown)=>e instanceof LicenceError&&e.status===503);
});
test("validité effective, synthèse de clubs sans équipe et absence de données personnelles dans la projection",async()=>{
 const setup=fixture({CLUBS:[...base.CLUBS,{id_club:"0003",nom_club:"Sans équipe",id_entente:"ENT-1"}],ATHLETE_AFFILIATIONS:[{...base.ATHLETE_AFFILIATIONS[0],id_statut_affiliation:"SAF002",date_fin:"2026-01-02"}],ATHLETE_LICENCES:[{id_licence:"L1",id_athlete:"ATH-1",id_saison:"SAI006",id_affiliation_athlete:"AFA-1",id_statut_licence:"STL001"}]});
 const list=await listAthleteLicences({}, {role:"federal"},setup.deps);assert.equal(list.licences[0].valid,false);assert.equal(list.licences[0].statusId,"STL001");
 const summary=await athleteLicenceClubSummary({role:"ligue",ligueId:"LIG-1"},setup.deps);assert.equal(summary.clubs.length,2);assert.equal(summary.summary[0].actives,0);assert.equal(summary.summary[0].nonActives,1);assert.equal(JSON.stringify(summary).includes("Alice"),false);
});
test("les options du formulaire lisent uniquement les deux référentiels nécessaires",async()=>{
 const calls:string[]=[];await athleteLicenceOptions({...fixture().deps as any,readRows:async({sheet}:{sheet:string})=>{calls.push(sheet);return base[sheet]||[]}});assert.deepEqual(calls.sort(),["SAISON","STATUT_LICENCE"]);
});
