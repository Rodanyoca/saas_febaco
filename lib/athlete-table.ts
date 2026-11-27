import type { Athlete } from "@/lib/models"

/** Fields consumed by the athlete table, its local controls and mobile card. */
export const athleteTableFields = [
  "id", "__key", "nomComplet", "nom_complet", "prenom", "nom", "avatarUrl",
  "sexe", "dateNaissance", "idNational", "idFiba", "statut",
  "licenceNumero", "licenceDisplay", "licenceState", "licenceAmbiguous",
] as const

type TableField = typeof athleteTableFields[number]
export type AthleteTableRow = Pick<Athlete, Extract<keyof Athlete, TableField>> & {
  nom_complet?: string
  licenceAmbiguous?: boolean
}

/** Preserve values and missing fields; never fabricate defaults or alter IDs. */
export function projectAthleteTableRow<T extends Record<string, unknown>>(actor: T) {
  const projected: Partial<Record<TableField, unknown>> = {}
  for (const field of athleteTableFields) {
    if (Object.hasOwn(actor, field)) projected[field] = actor[field]
  }
  return projected as Pick<T, Extract<TableField, keyof T>>
}
