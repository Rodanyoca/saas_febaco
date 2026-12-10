import assert from "node:assert/strict"
import test from "node:test"
import { clearActorListCache, readActorListCache, writeActorListCache } from "../lib/actor-list-cache"

test("actor list cache serves fresh data and expires it after one minute", () => {
  clearActorListCache()
  writeActorListCache("actors", ["fresh"], 1_000)

  assert.deepEqual(readActorListCache<string[]>("actors", 60_999), ["fresh"])
  assert.equal(readActorListCache<string[]>("actors", 61_000), undefined)
})

test("actor list cache can invalidate one resource without clearing others", () => {
  clearActorListCache()
  writeActorListCache("athletes", ["athlete"])
  writeActorListCache("coachs", ["coach"])

  clearActorListCache("athletes")

  assert.equal(readActorListCache<string[]>("athletes"), undefined)
  assert.deepEqual(readActorListCache<string[]>("coachs"), ["coach"])
  clearActorListCache()
})
