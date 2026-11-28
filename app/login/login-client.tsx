"use client"

import { useRef, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Image from "next/image"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Eye, EyeOff, LoaderCircle, LockKeyhole } from "lucide-react"
import { LOGIN_MESSAGES, validateLoginFields, loginResponseFailure, loginRedirectDestination, type LoginFieldErrors, type LoginClientFailure } from "@/lib/auth/login-contract"

import { Label } from "@/components/ui/label"
import styles from "./login.module.css"

type SubmissionPhase = "idle" | "request" | "redirect"

export default function LoginClient() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [showPassword, setShowPassword] = useState(false)
  const [phase, setPhase] = useState<SubmissionPhase>("idle")
  const [error, setError] = useState<LoginClientFailure | null>(null)
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({})
  const emailInput = useRef<HTMLInputElement>(null), passwordInput = useRef<HTMLInputElement>(null)
  const submissionLocked = useRef(false)
  const isLoading = phase !== "idle"
  const [formData, setFormData] = useState({ email: "", password: "" })
  const changeField = (field: "email" | "password", value: string) => {
    setFormData(current => ({ ...current, [field]: value }))
    setFieldErrors(current => { const next = { ...current }; delete next[field]; return next })
    setError(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submissionLocked.current) return
    const validation = validateLoginFields(formData.email, formData.password)
    setFieldErrors(validation)
    if (Object.keys(validation).length) {
      setError(null)
      requestAnimationFrame(() => (validation.email ? emailInput : passwordInput).current?.focus())
      return
    }
    submissionLocked.current = true
    setPhase("request")
    let authenticated = false

    try {
      let res: Response
      try { res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      }) } catch { setError({ kind: "network" }); return }
      let json: unknown
      try { json = await res.json() } catch (cause) { setError({ kind: cause instanceof TypeError ? "network" : "service" }); return }

      if (!res.ok) {
        const result = loginResponseFailure(res.status, json, res.headers.get("Retry-After"))
        setFieldErrors(result.fields)
        if (Object.keys(result.fields).length) { setError(null); requestAnimationFrame(() => (result.fields.email ? emailInput : passwordInput).current?.focus()) }
        else setError(result.failure)
        return
      }

      const data = json && typeof json === "object" ? json as { ok?: unknown; redirectTo?: unknown } : null
      const destination = data?.ok === true ? loginRedirectDestination(searchParams.get("next"), data.redirectTo) : null
      if (!destination) { setError({ kind: "service" }); return }
      setPhase("redirect")
      router.push(destination)
      authenticated = true
    } catch {
      setError({ kind: "service" })
    } finally {
      if (!authenticated) {
        submissionLocked.current = false
        setPhase("idle")
      }
    }
  }

  return (
    <main className={styles.page}>
      <section className={styles.hero} aria-labelledby="institution-title">
        <div className={styles.heroInner}>
          <div className={styles.brandLockup}>
            <div className={styles.brandLogo}>
              <Image src="/images/logo-febaco.png" alt="Logo de la Fédération de Basketball du Congo" fill priority sizes="(max-width: 1023px) 240px, (max-width: 1440px) 48vw, 660px" className={styles.brandLogoImage} />
            </div>
            <div>
              <p className={styles.brandName}>FEBACO</p>
            </div>
          </div>
          <div className={styles.heroContent}>
            <p className={styles.eyebrow}>Fédération sportive nationale</p>
            <h1 id="institution-title">Ensemble, portons plus haut les couleurs de la RDC.</h1>
            <p className={styles.introduction}>Une plateforme fédérale dédiée aux structures, aux acteurs et au développement du basketball congolais.</p>
          </div>
        </div>
        <div className={styles.nationalLine} aria-hidden="true" />
      </section>

      <aside className={styles.loginPanel} aria-labelledby="login-title">
        <div className={styles.panelContent}>
          <div className={styles.mobileBrand}><Image src="/images/logo-febaco.png" alt="FEBACO" width={240} height={240} /></div>
          <div className={styles.welcome}>
            <p className={styles.panelEyebrow}>Fédération de Basketball du Congo</p>
            <h2 id="login-title">Espace institutionnel</h2>
          </div>

          <form onSubmit={handleSubmit} noValidate className={styles.form} aria-busy={isLoading}>
            <div className={styles.field}>
              <Label htmlFor="email">Adresse e-mail</Label>
              <div className={styles.inputWrap}>
                <Input ref={emailInput} id="email" name="email" type="email" autoComplete="username" autoCapitalize="none" spellCheck={false} value={formData.email} onChange={(event) => changeField("email", event.target.value)} disabled={isLoading} aria-invalid={!!fieldErrors.email} aria-describedby={fieldErrors.email ? "email-error" : error ? "login-error" : undefined} required />
              </div>
              <p id="email-error" className={styles.fieldError} role={fieldErrors.email ? "alert" : undefined}>{fieldErrors.email}</p>
            </div>

            <div className={styles.field}>
              <Label htmlFor="password">Mot de passe</Label>
              <div className={styles.inputWrap}>
                <Input ref={passwordInput} id="password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" value={formData.password} onChange={(event) => changeField("password", event.target.value)} disabled={isLoading} aria-invalid={!!fieldErrors.password} aria-describedby={fieldErrors.password ? "password-error" : error ? "login-error" : undefined} required />
                <button type="button" className={styles.passwordToggle} disabled={isLoading} onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}>
                  {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                </button>
              </div>
              <p id="password-error" className={styles.fieldError} role={fieldErrors.password ? "alert" : undefined}>{fieldErrors.password}</p>
            </div>

            <div className={styles.messageSlot}>
              {error && <p id="login-error" className={styles.error} role="alert">{LOGIN_MESSAGES[error.kind]}{error.retryAt ? ` Nouvelle tentative possible à ${new Date(error.retryAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}.` : ""}</p>}
            </div>
            <Button type="submit" className={styles.submit} disabled={isLoading}>
              {isLoading && <LoaderCircle className={styles.spinner} aria-hidden="true" />}
              {!isLoading && <LockKeyhole aria-hidden="true" />}
              <span aria-live="polite">{phase === "redirect" ? "Redirection en cours…" : isLoading ? "Connexion en cours…" : "Se connecter"}</span>
            </Button>
          </form>

          <nav aria-label="Informations institutionnelles" className={styles.legalLinks}>
            <Link href="/confidentialite">Politique de confidentialité</Link>
            <Link href="/conditions-utilisation">Conditions d’utilisation</Link>
          </nav>
          <p className={styles.platformLabel}>Plateforme du standard national de données sportives congolais</p>
          <p className={styles.signature} aria-label="Design par DS Concept"><span>Design by</span><strong>DS Concept</strong></p>
        </div>
      </aside>
    </main>
  )
}
