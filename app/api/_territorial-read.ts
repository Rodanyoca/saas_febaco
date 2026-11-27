import { NextResponse } from "next/server"
import { getSessionUser } from "@/lib/auth-session"
import { loadTerritorialProfile, type ProfileKind } from "@/lib/territorial-profile"
import { TerritorialError } from "@/lib/territorial"
import { loadClubActors } from "@/lib/club-actors"

export async function handleTerritorialRead(kind: ProfileKind, id: string) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: "Authentification requise." }, { status: 401 })
  try {
    const profile = await loadTerritorialProfile(kind, id)
    const actors = kind === "clubs" ? await loadClubActors(profile.entity.id, profile.equipes) : undefined
    return NextResponse.json({ ...profile, ...(actors ? { actors } : {}), [kind === "ligues" ? "ligue" : kind === "ententes" ? "entente" : "club"]: profile.entity, canEdit: user.role === "federal" && (user.typeUser === "ADMIN" || user.estSuperAdmin === true) })
  } catch (error) {
    return NextResponse.json({ error: error instanceof TerritorialError ? error.message : "Les données territoriales sont temporairement indisponibles." }, { status: error instanceof TerritorialError ? error.status : 503 })
  }
}
