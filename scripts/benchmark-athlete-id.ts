import assert from "node:assert/strict"
import { performance } from "node:perf_hooks"
import { athletesById, normalizeActor } from "../lib/actors"
import { sortAthletesAlphabetically } from "../lib/athlete-sort"
import { resolveAthleteAgeCategory } from "../lib/athlete-age-category"

// Donnees synthetiques deja lues et autorisees : ni reseau, ni cache, ni HTTP mesures.
const rows = Array.from({ length: 26198 }, (_, i) => ({
  id_athlete: `ATH-${i}`, nom_complet: `${["Zulu", "Élodie", "Anne-Marie", "Alpha"][i % 4]} ${26198 - i}`,
  date_naissance: "2000-01-01", id_sexe: "M", statut: "ACTIF",
}))
const categories = [{ age_min: "0", age_max: "100", nom_categorie_age: "Toutes" }]
const enrich = (actor: Record<string, string>): Record<string, string> => ({ ...actor, categorie: resolveAthleteAgeCategory(actor.dateNaissance || actor.date_de_naissance, categories).label })
const before = (id: string) => sortAthletesAlphabetically(rows.map(row => normalizeActor("athletes", row))).map(enrich).filter(actor => actor.id.toLowerCase() === id)
const after = (id: string) => athletesById(rows, id).map(enrich).filter(actor => actor.id.toLowerCase() === id)
const median = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)]
for (const id of ["ath-13099", "unknown"]) {
  for (let i = 0; i < 2; i++) assert.deepEqual(after(id), before(id))
  const samples = { before: [] as { elapsedMs: number; cpuMs: number }[], after: [] as { elapsedMs: number; cpuMs: number }[] }
  for (let round = 0; round < 7; round++) {
    for (const method of round % 2 ? ["after", "before"] as const : ["before", "after"] as const) {
      const cpu = process.cpuUsage(), start = performance.now()
      const result = (method === "before" ? before : after)(id)
      const elapsedMs = performance.now() - start, used = process.cpuUsage(cpu)
      samples[method].push({ elapsedMs, cpuMs: (used.user + used.system) / 1000 })
      assert.deepEqual(result, after(id))
    }
  }
  console.log(JSON.stringify({ source: "synthetic-authorized-memory", rows: rows.length, lookup: id === "unknown" ? "unknown" : "individual", node: process.version, warmups: 2, rounds: 7, equivalent: true,
    before: { medianElapsedMs: median(samples.before.map(s => s.elapsedMs)), medianCpuMs: median(samples.before.map(s => s.cpuMs)) },
    after: { medianElapsedMs: median(samples.after.map(s => s.elapsedMs)), medianCpuMs: median(samples.after.map(s => s.cpuMs)) }, samples }))
}
