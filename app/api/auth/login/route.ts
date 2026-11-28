import { readAuthJson } from "@/lib/auth/request-body"
import { randomUUID } from "node:crypto"
import { NextResponse } from "next/server"
import { createSession } from "@/lib/auth-session"
import { attemptState, recordAttempt, progressiveDelay, waitForDelay } from "@/lib/auth/attempts"
import { isMutationOriginAllowed } from "@/lib/auth/request-origin"
import { sessionSecret } from "@/lib/auth/config"
import { hashPassword, verifyPassword, PasswordHashError } from "@/lib/auth/password"
import { LOGIN_MESSAGES, normalizeLoginEmail, validateLoginFields, type LoginErrorCode, type LoginFieldErrors } from "@/lib/auth/login-contract"
import { postLoginRoute } from "@/lib/auth/post-login-route"
import { getTelemetryKey, pseudonymizeTelemetry } from "@/lib/auth/telemetry-hash"
import { AUDIT_ACTIONS } from "@/lib/audit/actions"
import { writeAudit } from "@/lib/audit/logger"
import { getAuthenticationSnapshot } from "@/lib/users/data"

function failure(code: LoginErrorCode, status: number, fields?: LoginFieldErrors, retryAfterSeconds?: number) {
  const error = code === "INVALID_CREDENTIALS" ? LOGIN_MESSAGES.credentials : code === "RATE_LIMITED" ? LOGIN_MESSAGES.rate : code === "INPUT_INVALID" ? LOGIN_MESSAGES.validation : LOGIN_MESSAGES.service
  return NextResponse.json({ code, error, ...(fields ? { fields } : {}), ...(retryAfterSeconds ? { retryAfterSeconds } : {}) }, { status, ...(retryAfterSeconds ? { headers: { "Retry-After": String(retryAfterSeconds) } } : {}) })
}
const denied = () => failure("INVALID_CREDENTIALS", 401)
const dummyHash = hashPassword(randomUUID())

function clientAddress(request: Request) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip")?.trim() || "adresse-indisponible"
}

export async function POST(request: Request) {
  if (!isMutationOriginAllowed(request)) return failure("REQUEST_REJECTED", 403)
  let body: { email?: unknown; password?: unknown }
  try { body = await readAuthJson(request) as { email?: unknown; password?: unknown } } catch { return failure("INPUT_INVALID", 400) }
  if (!body || typeof body !== "object" || Array.isArray(body)) return failure("INPUT_INVALID", 400)
  const fields = validateLoginFields(body.email, body.password)
  if (Object.keys(fields).length) return failure("INPUT_INVALID", 400, fields)
  const email = normalizeLoginEmail(body.email), password = body.password as string

  const now = new Date(), requestId = randomUUID()
  let stage: "configuration" | "snapshot" | "verification" | "persistence" | "session" | "redirect" = "configuration"
  try {
    sessionSecret()
    const telemetryKey = getTelemetryKey()
    const identifiantHash = pseudonymizeTelemetry(email, telemetryKey), ipHash = pseudonymizeTelemetry(clientAddress(request), telemetryKey)
    stage = "snapshot"
    const { attempts, user, authorizations, adapter } = await getAuthenticationSnapshot(email)
    const state = attemptState(attempts, identifiantHash, ipHash, now)
    if (state.blocked) {
      stage = "persistence"
      await Promise.all([
        recordAttempt({ adapter, identifiantHash, ipHash, result: "REFUS_BLOCAGE_TEMPORAIRE", requestId, now }),
        writeAudit({ adapter, action: AUDIT_ACTIONS.LOGIN, typeObjet: "SESSION", result: "ECHEC", requestId, details: { motif: "REFUS_GENERIQUE" }, now }),
      ])
      await waitForDelay(state.delayMs)
      const seconds = state.blockedUntil ? Math.max(0, Math.ceil((state.blockedUntil.getTime() - Date.now()) / 1000)) : 0
      return failure("RATE_LIMITED", 429, undefined, seconds || undefined)
    }

    stage = "verification"
    const fallbackHash = await dummyHash
    const passwordMatches = await verifyPassword(password, user?.passwordHash ?? fallbackHash)
    const temporaryAccessValid = !user?.doitChangerMotDePasse || Boolean(user.dateExpirationAccesTemporaire && Date.parse(user.dateExpirationAccesTemporaire) > now.getTime())
    const accepted = Boolean(user && user.statut === "ACTIF" && temporaryAccessValid && passwordMatches)
    if (!accepted) {
      stage = "persistence"
      await Promise.all([
        recordAttempt({ adapter, identifiantHash, ipHash, result: "ECHEC", requestId, now }),
        writeAudit({ adapter, actorId: user?.idUser, action: AUDIT_ACTIONS.LOGIN, typeObjet: "SESSION", objectId: user?.idUser, result: "ECHEC", requestId, details: { motif: "REFUS_GENERIQUE" }, now }),
      ])
      await waitForDelay(progressiveDelay(state.failures + 1))
      return denied()
    }
    if (!user) throw new Error("État de connexion incohérent.")

    stage = "persistence"
    await recordAttempt({ adapter, identifiantHash, ipHash, result: "SUCCES", requestId, now })
    await writeAudit({ adapter, actorId: user.idUser, action: AUDIT_ACTIONS.LOGIN, typeObjet: "SESSION", objectId: user.idUser, result: "SUCCES", requestId, now })
    await adapter.updateRow!("USERS", "id_user", user.idUser, { derniere_connexion: now.toISOString() })
    stage = "redirect"
    const redirectTo = postLoginRoute(user, authorizations)
    stage = "session"
    await createSession({ idUser: user.idUser, sessionVersion: user.sessionVersion })
    return NextResponse.json({ ok: true, redirectTo })
  } catch (error) {
    const unexpected = stage === "redirect" || (stage === "verification" && !(error instanceof PasswordHashError))
    const code = unexpected ? "INTERNAL_ERROR" : "AUTH_UNAVAILABLE"
    console.error("[auth/login]", { code, stage, requestId })
    return failure(code, unexpected ? 500 : 503)
  }
}
