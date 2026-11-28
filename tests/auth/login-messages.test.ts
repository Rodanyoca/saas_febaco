import test from "node:test"
import assert from "node:assert/strict"
import { LOGIN_MESSAGES, normalizeLoginEmail, validateLoginFields, loginResponseFailure, loginRedirectDestination } from "../../lib/auth/login-contract"
import { normalizeEmail } from "../../lib/users/validation"
import { hashPassword, verifyPassword } from "../../lib/auth/password"
const { loginHarness } = require("../helpers/login-route.cjs")

test("adresse inconnue et mauvais mot de passe : même réponse publique stable et une seule vérification", async () => {
  const h = loginHarness(), user = h.state.user
  h.state.user = null
  const unknown = await h.post({ email: "someone@example.invalid", password: "Synthetic wrong input" })
  h.state.user = user
  const wrong = await h.post({ email: "someone@example.invalid", password: "Synthetic wrong input" })
  assert.equal(unknown.status, 401); assert.equal(wrong.status, 401)
  assert.deepEqual(unknown.body, wrong.body)
  assert.deepEqual(unknown.body, { code: "INVALID_CREDENTIALS", error: "Adresse e-mail ou mot de passe incorrect. Vérifiez votre saisie." })
  assert.equal(h.state.verifies, 2); assert.equal(h.state.dummyHashes, 1); assert.equal(h.state.reads, 2); assert.equal(h.state.sessions, 0)
  assert.equal(unknown.headers.get("set-cookie"), null); assert.equal(wrong.headers.get("set-cookie"), null)
})

test("saisie serveur : champs vides, format, types, JSON et tailles refusés avant lecture", async () => {
  const h = loginHarness()
  for (const body of [{ email: "", password: "" }, { email: "invalid", password: "x" }, { email: "valid@example.invalid", password: "" }, { email: 12, password: 1 }, { email: "valid@example.invalid", password: "x".repeat(1025) }, [], null]) {
    const result = await h.post(body); assert.equal(result.status, 400); assert.equal(result.body.code, "INPUT_INVALID")
  }
  assert.equal((await h.post({}, { raw: "{" })).status, 400)
  assert.equal((await h.post({}, { raw: " ".repeat(9000) })).status, 400)
  const empty = await h.post({ email: " ", password: "" })
  assert.deepEqual(empty.body.fields, { email: LOGIN_MESSAGES.emailRequired, password: LOGIN_MESSAGES.passwordRequired })
  assert.equal(h.state.reads, 0); assert.equal(h.state.verifies, 0)
})
test("normalisation d'e-mail conforme au repository, mot de passe préservé et succès confirmé", async () => {
  const h = loginHarness(), phrase = h.state.correctPassword
  const success = await h.post({ email: "  Person@Example.Invalid  ", password: phrase })
  assert.equal(h.state.lastEmail, "person@example.invalid"); assert.ok(h.state.lastPassword === phrase, "Le mot de passe doit être conservé exactement")
  assert.deepEqual(success.body, { ok: true, redirectTo: "/mon-compte" }); assert.equal(h.state.sessions, 1); assert.equal(h.state.updates, 1); assert.equal(h.state.reads, 1)
  assert.equal((await h.post({ email: "person@example.invalid", password: phrase.trim() })).status, 401)
  for (const email of ["A@EXAMPLE.INVALID", "  a@example.invalid ", "é@example.invalid"]) assert.equal(normalizeLoginEmail(email), normalizeEmail(email))
  assert.deepEqual(validateLoginFields("a@example.invalid", " "), {})
})
test("vrai scrypt : les espaces significatifs ne sont ni retirés ni normalisés", async () => {
  const phrase = " Synthetic password fixture with 123! "
  const hash = await hashPassword(phrase)
  assert.ok(await verifyPassword(phrase, hash))
  assert.equal(await verifyPassword(phrase.trim(), hash), false)
})
test("limitation persistante inchangée, réponse 429 et délai fiable indépendants de l'existence", async () => {
  const h = loginHarness(), email = "fixture@example.invalid", user = h.state.user
  h.state.attempts = Array.from({ length: 10 }, (_,i) => ({ idTentative: String(i), identifiantHash: h.pseudo(email), ipHash: "synthetic-ip", dateTentative: new Date(h.now-i*1000).toISOString(), resultat: "ECHEC", requestId: String(i) }))
  const known = await h.post({ email, password: "synthetic" }); h.state.user = null
  const unknown = await h.post({ email, password: "synthetic" }); h.state.user = user
  assert.equal(known.status, 429); assert.deepEqual(known.body, unknown.body)
  assert.equal(known.body.error, LOGIN_MESSAGES.rate); assert.equal(known.headers.get("Retry-After"), "1800"); assert.equal(known.body.retryAfterSeconds, 1800)
  assert.equal(h.state.verifies, 0); assert.ok(h.state.delays.every((ms: number) => ms === 2000))
  assert.ok(h.state.recorded.every((r: string) => r === "REFUS_BLOCAGE_TEMPORAIRE"))
})
test("compte inactif/accès expiré refusé sans indication publique ; première connexion conservée", async () => {
  const h = loginHarness(), input = { email: "fixture@example.invalid", password: h.state.correctPassword }
  h.state.user.statut = "INACTIF"
  const inactive = await h.post(input); assert.equal(inactive.status, 401); assert.equal(inactive.body.code, "INVALID_CREDENTIALS")
  h.state.user.statut = "ACTIF"; h.state.user.doitChangerMotDePasse = true; h.state.user.dateExpirationAccesTemporaire = new Date(h.now-1000).toISOString()
  assert.deepEqual((await h.post(input)).body, inactive.body)
  h.state.user.dateExpirationAccesTemporaire = new Date(h.now+86400000).toISOString()
  assert.deepEqual((await h.post(input)).body, { ok: true, redirectTo: "/activation" }); assert.equal(h.state.sessions, 1)
})
test("source/configuration/audit/session indisponibles, sans diagnostic ni identifiants dans les logs", async () => {
  for (const flag of ["snapshotFail", "configFail", "auditFail", "sessionFail"]) {
    const h = loginHarness(); h.state[flag] = true
    const result = await h.post({ email: "fixture@example.invalid", password: h.state.correctPassword })
    assert.equal(result.status, 503); assert.deepEqual(result.body, { code: "AUTH_UNAVAILABLE", error: LOGIN_MESSAGES.service })
    const logs = JSON.stringify(h.state.logs)
    assert.equal(logs.includes("example.invalid"), false); assert.ok(!logs.includes(h.state.correctPassword), "Aucun mot de passe dans les logs"); assert.equal(logs.includes("Synthetic source outage"), false)
  }
})
test("erreur inattendue distincte, hash non reconnu indisponible, origine refusée sans lecture", async () => {
  const h = loginHarness(), input = { email: "fixture@example.invalid", password: "synthetic" }
  h.state.verifyFail = new Error("Synthetic unexpected")
  const error = await h.post(input); assert.equal(error.status, 500); assert.equal(error.body.code, "INTERNAL_ERROR"); assert.equal(error.body.error, LOGIN_MESSAGES.service)
  h.state.verifyFail = new h.PasswordHashError("Synthetic hash failure")
  assert.equal((await h.post(input)).body.code, "AUTH_UNAVAILABLE")
  const before = h.state.reads
  const forbidden = await h.post(input, { origin: "https://other.invalid" }); assert.equal(forbidden.status, 403); assert.equal(forbidden.body.code, "REQUEST_REJECTED"); assert.equal(h.state.reads, before)
})
test("contrat client : champs sûrs, erreurs communes, délais et redirections internes", () => {
  assert.deepEqual(validateLoginFields("", ""), { email: LOGIN_MESSAGES.emailRequired, password: LOGIN_MESSAGES.passwordRequired })
  assert.equal(validateLoginFields("invalid", "x").email, LOGIN_MESSAGES.emailInvalid)
  assert.equal(loginResponseFailure(401, { error: "raw account detail" }, null).failure.kind, "credentials")
  assert.deepEqual(loginResponseFailure(401, {}, null).fields, {})
  assert.equal(loginResponseFailure(403, {}, null).failure.kind, "service")
  const now = Date.UTC(2026,10,27,12)
  assert.equal(loginResponseFailure(429, {}, "120", now).failure.retryAt, now+120000)
  assert.equal(loginResponseFailure(429, { retryAfterSeconds: 60 }, null, now).failure.retryAt, now+60000)
  assert.equal(loginResponseFailure(429, {}, "garbage", now).failure.retryAt, undefined)
  assert.deepEqual(loginResponseFailure(400, { code: "INPUT_INVALID", fields: { email: "Account exists" } }, null).fields, {})
  for (const next of ["https://other.invalid", "//other.invalid", "/\\other.invalid", "/\n/other.invalid"]) assert.equal(loginRedirectDestination(next,"/dashboard"), "/dashboard")
  assert.equal(loginRedirectDestination("/dashboard/athletes", "/activation"), "/activation")
  assert.equal(loginRedirectDestination("/dashboard/athletes", "/dashboard"), "/dashboard/athletes")
  assert.equal(loginRedirectDestination(null, "https://other.invalid"), null)
})
