"use client"

import Link from "next/link"
import type { ReactNode } from "react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { StatusBadge } from "@/components/dashboard/status-badge"
import { actorAge, actorSexLabel } from "@/lib/actor-presentation"
import type { ActorKind } from "@/lib/actors"

type CardActor = { id: string; nomComplet?: string; nom_complet?: string; prenom?: string; nom?: string; avatarUrl?: string; statut: string; sexe?: string; dateNaissance?: string; licenceDisplay?: string; licenceAmbiguous?: boolean; idNational?: string; idFiba?: string; role?: string; niveau?: string; grade?: string; specialite?: string }

export function ActorMobileCard({ actor, kind, editAction }: { actor: CardActor; kind: ActorKind; editAction?: ReactNode }) {
  const name = actor.nomComplet || actor.nom_complet || [actor.prenom, actor.nom].filter(Boolean).join(" ") || actor.id
  const age = actorAge(actor.dateNaissance)
  return <div className="rounded-xl border bg-card p-4">
    <div className="flex items-start gap-3">
      <Avatar className="size-10"><AvatarImage src={actor.avatarUrl || undefined} alt="" /><AvatarFallback>{name.split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase()}</AvatarFallback></Avatar>
      <div className="min-w-0 flex-1"><p className="break-words font-semibold">{name}</p><p className="mt-1 break-all text-xs text-muted-foreground">{actor.id}</p></div>
      <StatusBadge status={actor.statut} />
    </div>
    <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
      {kind !== "autres" ? <div><dt className="text-muted-foreground">Licence</dt><dd className="break-all">{actor.licenceAmbiguous ? "À vérifier" : actor.licenceDisplay || "Non renseignée"}</dd></div> : <div><dt className="text-muted-foreground">Rôle</dt><dd className="break-words">{actor.role || "Non renseigné"}</dd></div>}
      <div><dt className="text-muted-foreground">Sexe / âge</dt><dd>{actorSexLabel(actor.sexe) || "Non renseigné"}{age !== null ? ` · ${age} ans` : ""}</dd></div>
      {kind === "coachs" || kind === "arbitres" || kind === "medecins" ? <div><dt className="text-muted-foreground">{kind === "coachs" ? "Niveau" : kind === "arbitres" ? "Grade" : "Spécialité"}</dt><dd className="break-words">{(kind === "coachs" ? actor.niveau : kind === "arbitres" ? actor.grade : actor.specialite) || "Non renseigné"}</dd></div> : null}
      {kind !== "autres" ? <><div><dt className="text-muted-foreground">ID national</dt><dd className="break-all">{actor.idNational || "Non renseigné"}</dd></div><div><dt className="text-muted-foreground">ID international</dt><dd className="break-all">{actor.idFiba || "Non renseigné"}</dd></div></> : null}
    </dl>
    <div className="mt-4 flex gap-2">
      <Link className="min-w-0 flex-1 rounded-md border px-3 py-2 text-center text-sm font-medium hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring" href={`/dashboard/${kind}/${encodeURIComponent(actor.id)}`}>Voir la fiche</Link>
      {editAction}
    </div>
  </div>
}
