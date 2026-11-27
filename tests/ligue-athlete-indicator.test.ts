// The former source assertion failed before this lot: no athlete counter existed in the league page.
import test from "node:test"
import assert from "node:assert/strict"
import { loadTerritorialProfile } from "../lib/territorial-profile"
import type { readSheetRows, readSheetRowsBatch } from "../lib/google-sheets"
test("la fiche ligue compte les équipes sans précharger les profils d'athlètes", async () => {
  const calls: string[] = []
  const source = {
    read: (async ({ sheet }: { sheet: string }) => { calls.push(sheet); return [] }) as typeof readSheetRows,
    batch: (async ({ block, sheets }: { block: string; sheets: string[] }) => { calls.push(...sheets); return block === "structure" ? { LIGUES: [{id_ligue:"01",nom_ligue:"Ligue"}],ENTENTES:[{id_entente:"0101",id_ligue:"01"}],CLUBS:[{id_club:"1",id_entente:"0101"}],EQUIPES:[{id_equipe:"101",id_club:"1"}] } : {} }) as typeof readSheetRowsBatch,
  }
  const profile = await loadTerritorialProfile("ligues", "01", source)
  assert.equal(profile.equipes.length, 1)
  assert.equal(profile.clubs[0].equipeCount, "1")
  assert.ok(!calls.includes("ATHLETES"))
})