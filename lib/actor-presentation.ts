import { formatDateForSheet } from "@/lib/compact-date"

export const actorNameCollator = new Intl.Collator("fr", { sensitivity: "base", ignorePunctuation: true })

export function actorSexLabel(value: unknown): string {
  const raw = String(value ?? "").trim()
  const sex = raw.normalize("NFD").replace(/\p{Diacritic}/gu, "").toUpperCase()
  if (["M", "MASCULIN", "MASCULINE", "SEX001"].includes(sex)) return "M"
  if (["F", "FEMININ", "FEMININE", "SEX002"].includes(sex)) return "F"
  if (["AUTRE", "SEX099"].includes(sex)) return "Autre"
  return raw
}

export function actorAge(value?: string, today = new Date()): number | null {
  if (!value?.trim()) return null
  let iso: string
  try { iso = formatDateForSheet(value) } catch { return null }
  const [year, month, day] = iso.split("-").map(Number)
  let age = today.getFullYear() - year
  if (today.getMonth() + 1 < month || (today.getMonth() + 1 === month && today.getDate() < day)) age--
  return age >= 0 ? age : null
}
