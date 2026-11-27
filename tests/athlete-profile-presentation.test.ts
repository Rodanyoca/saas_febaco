import test from "node:test"
import assert from "node:assert/strict"
import { athleteAffiliationSummary, athleteSex, kinshasaDay, lifetimeLicenceNumber } from "../lib/athlete-profile-presentation"
const row = {id_statut_affiliation:"SAF001",date_debut:"2020-01-01",date_fin:"",clubId:"001",club:"Club test",id_equipe:"00101"}
test("synthèse athlète : même club via plusieurs équipes, dates et zéro initial",()=>{
  const summary=athleteAffiliationSummary({status:"ready",items:[row,{...row,id_equipe:"00102"},{...row,id_statut_affiliation:"SAF002",date_debut:"2019-01-01",date_fin:"2019-12-31"}]},"2026-11-25")
  assert.equal(summary.club,"Club test");assert.equal(summary.first,"01/01/2019")
  assert.equal(athleteAffiliationSummary({status:"ready",items:[row,{...row,clubId:"002",club:"Autre club"}]},"2026-11-25").club,"Plusieurs clubs actuels à vérifier")
})
test("synthèse : références et dates invalides, futures et erreur ≠ vide",()=>{
  assert.equal(athleteAffiliationSummary({status:"ready",items:[{...row,date_debut:"2030-01-01"}]},"2026-11-25").club,"Aucune affiliation active")
  const invalid=athleteAffiliationSummary({status:"ready",items:[{...row,date_debut:"date invalide"}]},"2026-11-25")
  assert.equal(invalid.club,"Rattachement à vérifier");assert.equal(invalid.first,"Dates à vérifier")
  assert.equal(athleteAffiliationSummary({status:"ready",items:[{...row,anomalie:"Parent introuvable"}]},"2026-11-25").club,"Rattachement à vérifier")
  assert.equal(athleteAffiliationSummary({status:"error",items:[]},"2026-11-25").club,"Indisponible")
  assert.equal(athleteAffiliationSummary({status:"loading",items:[]},"2026-11-25").club,"Chargement…")
  assert.equal(athleteAffiliationSummary({status:"ready",items:[]},"2026-11-25").first,"Non renseignée")
})
test("numéro FEBACO à vie : périodes successives, autres personnes et ambiguïté",()=>{
  assert.equal(lifetimeLicenceNumber([{athleteId:"0001",numero:"00077"},{athleteId:"0001",numero:"00077"},{athleteId:"0002",numero:"999"}],"0001"),"00077")
  assert.equal(lifetimeLicenceNumber([{athleteId:"0001",numero:"00077"},{athleteId:"0001",numero:"00078"}],"0001"),"Numéros à vérifier")
  assert.equal(lifetimeLicenceNumber([],"0001"),"Aucun numéro renseigné")
})
test("sexe absent et Autre distincts ; calendrier de Kinshasa",()=>{
  assert.equal(athleteSex("SEX099"),"Autre");assert.equal(athleteSex(""),"Non renseigné");assert.equal(athleteSex("F"),"Féminin")
  assert.equal(kinshasaDay(new Date("2026-11-24T23:30:00Z")),"2026-11-25")
})
