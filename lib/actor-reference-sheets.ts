import type { ActorKind } from "./actors"
const extra: Record<ActorKind, string[]> = { athletes: [], coachs: [], arbitres: ["GRADES_ARBITRES"], officiels: [], medecins: ["SPECIALITES_MEDECINS"], autres: ["TYPES_AUTRES_ACTEURS"] }
export function actorReferenceSheets(kind?: string): string[] | null {
  if (kind === undefined) return ["SEXES", "SPECIALITES_MEDECINS", "TYPES_AUTRES_ACTEURS", "GRADES_ARBITRES"]
  return Object.hasOwn(extra,kind) ? ["SEXES",...extra[kind as ActorKind]] : null
}
