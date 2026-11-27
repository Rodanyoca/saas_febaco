import assert from "node:assert/strict"
import test from "node:test"
import { loadTerritorialProfile } from "../lib/territorial-profile"
import type { readSheetRows, readSheetRowsBatch } from "../lib/google-sheets"
test("les fiches territoriales relisent les noms des équipes avec un lot frais", async () => {
  let name = "Ancien nom"
  const source = { read: (async()=>[]) as typeof readSheetRows, batch: (async ({block, fresh}: {block:string;fresh?:boolean}) => {
    if(block !== "structure")return {}
    assert.equal(fresh,true)
    return { LIGUES:[{id_ligue:"01"}],ENTENTES:[{id_entente:"0101",id_ligue:"01"}],CLUBS:[{id_club:"1",id_entente:"0101"}],EQUIPES:[{id_equipe:"101",id_club:"1",nom_equipe:name}] }
  }) as typeof readSheetRowsBatch }
  assert.equal((await loadTerritorialProfile("ligues","01",source)).equipes[0].nom,"Ancien nom")
  name = "Nouveau nom"
  assert.equal((await loadTerritorialProfile("clubs","1",source)).equipes[0].nom,"Nouveau nom")
})