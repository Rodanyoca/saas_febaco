import assert from "node:assert/strict"
import test from "node:test"
import { readFile } from "node:fs/promises"

const actorLists = [
  "athletes",
  "coachs",
  "arbitres",
  "officiels",
  "medecins",
  "autres",
]

test("les listes de tous les acteurs proposent modifier sur desktop et mobile", async () => {
  for (const kind of actorLists) {
    const source = await readFile(`app/dashboard/${kind}/page.tsx`, "utf8")
    assert.match(source, /renderActions=\{[^\n]*ActorEditor/, `${kind}: action desktop manquante`)
    assert.match(source, /editAction=\{<ActorEditor/, `${kind}: action mobile manquante`)
  }
})
