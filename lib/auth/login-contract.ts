/** Public login contract, shared with the client. No user lookup or Node dependency. */
export const LOGIN_MESSAGES = {
  emailRequired: "Saisissez votre adresse e-mail.",
  emailInvalid: "Saisissez une adresse e-mail valide.",
  passwordRequired: "Saisissez votre mot de passe.",
  passwordTooLong: "Le mot de passe est trop long.",
  validation: "Vérifiez les champs du formulaire.",
  credentials: "Adresse e-mail ou mot de passe incorrect. Vérifiez votre saisie.",
  rate: "Trop de tentatives. Réessayez plus tard.",
  network: "Connexion impossible. Vérifiez votre connexion et réessayez.",
  service: "Le service de connexion est momentanément indisponible. Réessayez dans quelques instants.",
} as const
export type LoginErrorCode = "INPUT_INVALID" | "INVALID_CREDENTIALS" | "RATE_LIMITED" | "AUTH_UNAVAILABLE" | "INTERNAL_ERROR" | "REQUEST_REJECTED"
export type LoginFieldErrors = Partial<Record<"email" | "password", string>>
export type LoginClientFailure = { kind: "validation" | "credentials" | "rate" | "network" | "service"; retryAt?: number }
export const normalizeLoginEmail = (email: unknown) => typeof email === "string" ? email.trim().toLowerCase() : ""

export function validateLoginFields(email: unknown, password: unknown): LoginFieldErrors {
  const normalized = normalizeLoginEmail(email), errors: LoginFieldErrors = {}
  if (!normalized) errors.email = LOGIN_MESSAGES.emailRequired
  else if (normalized.length > 254 || !/^\S+@\S+\.\S+$/.test(normalized)) errors.email = LOGIN_MESSAGES.emailInvalid
  if (typeof password !== "string" || password.length === 0) errors.password = LOGIN_MESSAGES.passwordRequired
  else if (password.length > 1024) errors.password = LOGIN_MESSAGES.passwordTooLong
  return errors
}

export function loginResponseFailure(status: number, payload: unknown, retryAfter: string | null, now = Date.now()): { failure: LoginClientFailure; fields: LoginFieldErrors } {
  const body = payload && typeof payload === "object" ? payload as Record<string, unknown> : {}
  if (status === 401) return { failure: { kind: "credentials" }, fields: {} }
  if (status === 429) {
    const seconds = retryAfter && /^\d+$/.test(retryAfter.trim()) ? Number(retryAfter) : body.retryAfterSeconds
    const retryAt = typeof seconds === "number" && Number.isSafeInteger(seconds) && seconds > 0 ? now + seconds * 1000 : retryAfter ? Date.parse(retryAfter) : NaN
    return { failure: { kind: "rate", ...(Number.isFinite(retryAt) && retryAt > now && retryAt <= 8.64e15 ? { retryAt } : {}) }, fields: {} }
  }
  if (status === 400 && (body.code === "INPUT_INVALID" || body.code === undefined)) {
    const fields: LoginFieldErrors = {}, allowed: readonly string[] = [LOGIN_MESSAGES.emailRequired, LOGIN_MESSAGES.emailInvalid, LOGIN_MESSAGES.passwordRequired, LOGIN_MESSAGES.passwordTooLong]
    const raw = body.fields && typeof body.fields === "object" ? body.fields as Record<string, unknown> : {}
    for (const key of ["email", "password"] as const) if (typeof raw[key] === "string" && allowed.includes(raw[key])) fields[key] = raw[key]
    return { failure: { kind: "validation" }, fields }
  }
  return { failure: { kind: "service" }, fields: {} }
}

export function loginRedirectDestination(next: string | null, redirectTo: unknown): string | null {
  if (redirectTo === "/activation") return "/activation"
  if (typeof redirectTo !== "string" || !["/dashboard", "/dashboard/activites", "/mon-compte"].includes(redirectTo)) return null
  return next && next.startsWith("/") && !next.startsWith("//") && !next.includes("\\") && !/[\u0000-\u0020\u007f]/.test(next) ? next : redirectTo
}
