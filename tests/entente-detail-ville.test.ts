import assert from "node:assert/strict"
import test from "node:test"
import { readFile } from "node:fs/promises"

test("la fiche d'une entente affiche le nom de la ville, pas son identifiant", async () => {
  const api = await readFile("lib/territorial-profile.ts", "utf8")
  const page = await readFile("components/dashboard/territorial-profile-view.tsx", "utf8")

  assert.match(api, /ref\("VILLES", "id_ville", "nom_ville"\)/)
  assert.match(api, /ville:/)
  assert.ok(page.includes('value: entity.ville'))
  assert.doesNotMatch(page, /value:display\(entente\.id_ville\)/)
})
