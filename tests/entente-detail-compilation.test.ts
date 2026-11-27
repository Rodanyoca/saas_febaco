import test from "node:test"
import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"

test("la fiche entente charge ses données depuis une seule route métier", async () => {
  const source = await readFile("app/dashboard/ententes/[id]/page.tsx", "utf8")
  const component = await readFile("components/dashboard/territorial-profile-view.tsx", "utf8")
  assert.ok(source.includes('kind="ententes"'))
  assert.ok(component.includes('fetch(`/api/${kind}/${encodeURIComponent(id)}`'))
  assert.ok(!component.includes('/api/athletes'))
})
