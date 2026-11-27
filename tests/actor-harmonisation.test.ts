import test from "node:test"
import assert from "node:assert/strict"
import { actorAge, actorSexLabel } from "../lib/actor-presentation"
import { ActorError, mutateActor, normalizeActor, validateActorInput } from "../lib/actors"

test("présentation : absence et autre conservés, âge ISO/compact sans date fictive", () => {
  assert.equal(actorSexLabel(""), "")
  assert.equal(actorSexLabel("SEX099"), "Autre")
  assert.equal(actorSexLabel("féminin"), "F")
  assert.equal(actorAge("29/02/2000", new Date(2026, 1, 28)), 25)
  assert.equal(actorAge("2000-02-29", new Date(2026, 2, 1)), 26)
  assert.equal(actorAge("31/02/2000"), null)
  assert.equal(normalizeActor("athletes", { id_athlete: "0001", nom_complet: "Fixture" }).sexe, "")
})

test("contrat : dates compactes normalisées, invalides refusées et alias passeport lu", () => {
  const input = { nom_complet: "Fixture", id_sexe: "SEX001", statut: "ACTIF", date_de_naissance: "29/02/2000", date_de_delivrance_passeport: "01/03/2020", date_expiration_passeport: "01/03/2030" }
  const result = validateActorInput("athletes", input)
  assert.deepEqual(result.errors, {})
  assert.equal(result.values.date_de_naissance, "2000-02-29")
  assert.match(validateActorInput("athletes", { ...input, date_de_naissance: "31/02/2000" }).errors.date_de_naissance, /Date invalide/)
  assert.equal(normalizeActor("athletes", { id_athlete: "0001", nom_complet: "Fixture", date_delivrance_passeport: "2020-03-01" }).date_de_delivrance_passeport, "2020-03-01")
})

test("mutation : ID ambigu refusé sans écriture", async () => {
  let writes = 0
  const deps = { readRows: async () => [{ id_athlete: "0001" }, { id_athlete: "0001" }], writeRow: async () => { writes++; return {} } }
  await assert.rejects(() => mutateActor("athletes", "update", { nom_complet: "Fixture" }, "0001", deps as never), (error: unknown) => error instanceof ActorError && error.code === "IDENTIFIANT_AMBIGU")
  assert.equal(writes, 0)
})

test("mutation : utilise la confirmation d’écriture, sans relecture risquant un faux échec", async () => {
  let actorReads = 0, writes = 0
  const deps = {
    readRows: async (params: { sheet: string }) => {
      if (params.sheet === "SEXES") return [{ id_sexe: "SEX001" }]
      actorReads++; if (actorReads > 1) throw Error("relecture indisponible")
      return [{ id_athlete: "0001", nom_complet: "Avant", id_sexe: "SEX001", statut: "ACTIF", date_delivrance_passeport: "2020-03-01" }]
    },
    writeRow: async ({ values, id }: { values: Record<string, string>; id: string }) => { writes++; return { ...values, id_athlete: id } },
  }
  const saved = await mutateActor("athletes", "update", { nom_complet: "Après" }, "0001", deps as never)
  assert.equal(saved.id, "0001"); assert.equal(saved.nom_complet, "Après")
  assert.equal(saved.date_de_delivrance_passeport, "2020-03-01")
  assert.equal(actorReads, 1); assert.equal(writes, 1)
})
