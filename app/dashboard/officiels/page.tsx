"use client"

import { useEffect, useMemo, useState } from "react"
import { actorAge as calcAge, actorNameCollator, actorSexLabel } from "@/lib/actor-presentation"
import { ActorMobileCard } from "@/components/dashboard/actor-mobile-card"
import { Button } from "@/components/ui/button"
import { Header } from "@/components/dashboard/header"
import { DataTable, Column, Filter } from "@/components/dashboard/data-table"
import { StatusBadge } from "@/components/dashboard/status-badge"
import { ActorEditor, type ActorRecord } from "@/components/dashboard/actor-editor"
import { Officiel, getFilterOptions } from "@/lib/models"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { clearActorListCache, readActorListCache, writeActorListCache } from "@/lib/actor-list-cache"
import { useActorEditAccess } from "@/hooks/use-actor-edit-access"

function initials(prenom?: string, nom?: string): string {
  const p = String(prenom ?? "").trim()
  const n = String(nom ?? "").trim()
  const a = p ? p[0] : ""
  const b = n ? n[0] : ""
  const v = `${a}${b}`.toUpperCase()
  return v || "OF"
}



const columns: Column<Officiel>[] = [
  {
    key: "licenceDisplay",
    header: "Licence",
    className: "w-[12%] whitespace-normal break-all font-mono text-sm",
    render: (item) => <span className="block break-all leading-snug" title={item.licenceAmbiguous ? "Plusieurs licences valides : vérification administrative nécessaire." : undefined}>{item.licenceAmbiguous ? "À vérifier" : item.licenceDisplay || ""}</span>,
  },
  {
    key: "avatarUrl",
    header: "Avatar",
    className: "w-[6%] text-center",
    render: (item) => (
      <div className="flex justify-center">
        <Avatar className="size-10 shrink-0">
          <AvatarImage src={item.avatarUrl || undefined} alt={item.nomComplet || `${item.prenom} ${item.nom}`} />
          <AvatarFallback className="text-xs">{initials(item.prenom, item.nom)}</AvatarFallback>
        </Avatar>
      </div>
    ),
  },
  {
    key: "nomComplet",
    header: "Nom complet",
    className: "w-[28%] whitespace-normal font-medium",
    render: (item) => (
        <span className="block whitespace-normal break-words leading-snug">
          {item.nomComplet || `${item.prenom} ${item.nom}`}
        </span>
    ),
  },
  {
    key: "sexe",
    header: "Sexe / âge",
    className: "w-[8%] text-center",
    render: (item) => {
      const age = calcAge(item.dateNaissance)
      return (
        <div className="flex flex-col items-center leading-tight">
          <span className="text-sm font-semibold">{item.sexe || "-"}</span>
          <span className="whitespace-nowrap text-xs text-muted-foreground tabular-nums">{age !== null ? `${age} ans` : "-"}</span>
        </div>
      )
    },
  },
  {
    key: "idNational",
    header: "ID national",
    className: "w-[14%] whitespace-normal break-all font-mono text-sm",
    render: (item) => <span className="block break-all leading-snug">{item.idNational || "-"}</span>,
  },
  {
    key: "idFiba",
    header: "ID FIBA",
    className: "w-[14%] whitespace-normal break-all font-mono text-sm",
    render: (item) => <span className="block break-all leading-snug">{item.idFiba || "-"}</span>,
  },
  {
    key: "statut",
    header: "Statut",
    className: "w-[12%]",
    render: (item) => <StatusBadge status={item.statut} />,
  },
]

export default function OfficielsPage() {
  const [officiels, setOfficiels] = useState<Officiel[]>([])
  const [revision, setRevision] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const canEdit = useActorEditAccess()

  useEffect(() => {
    let canceled = false
    const controller = new AbortController()
    const cacheKey = "/api/officiels"
    if (revision > 0) clearActorListCache(cacheKey)
    const cached = revision === 0 ? readActorListCache<Officiel[]>(cacheKey) : undefined
    if (cached) {
      setOfficiels(cached)
      setError("")
      setLoading(false)
      return () => controller.abort()
    }
    ;(async () => {
      try {
        setLoading(true); setError("")
        const res = await fetch("/api/officiels", { cache: "no-store", signal: controller.signal })
        const json = await res.json()
        if (!res.ok) throw new Error(json.error || "Lecture impossible.")
        if (!canceled) {
          const raw = Array.isArray(json?.officiels) ? (json.officiels as Officiel[]) : []
          const cleaned = raw.map((officiel) => ({
              ...officiel,
              sexe: actorSexLabel(officiel.sexe),
              statut: String(officiel.statut ?? "").trim(),
            }))
          setOfficiels(cleaned)
          writeActorListCache(cacheKey, cleaned)
        }
      } catch (cause) {
        if (!canceled) { setOfficiels([]); setError(cause instanceof Error ? cause.message : "Lecture impossible.") }
      } finally { if (!canceled) setLoading(false) }
    })()

    return () => {
      canceled = true
      controller.abort()
    }
  }, [revision])

  const filters: Filter[] = useMemo(() => {
    return [
      {
        key: "sexe",
        label: "Sexe",
        options: [
          { value: "M", label: "M" },
          { value: "F", label: "F" },
        ],
      },
      {
        key: "statut",
        label: "Statut",
        options: getFilterOptions(officiels, "statut"),
      },
    ]
  }, [officiels])

  return (
    <div className="flex flex-col">
      <Header
        title="Officiels"
        subtitle="Liste des officiels et de leurs licences actuellement valides"
      />

      <div className="min-w-0 flex-1 p-4 sm:p-6">
        {loading ? <p role="status" className="mb-4 text-sm text-muted-foreground">Chargement des officiels et des licences…</p> : null}
        {error ? <div role="alert" className="mb-4 space-y-2 text-sm text-destructive"><p>Lecture temporairement indisponible.</p><Button variant="outline" onClick={()=>setRevision(value=>value+1)}>Réessayer</Button></div> : null}
        <div className="mb-4 flex justify-end"><ActorEditor kind="officiels" canEdit={canEdit} onSaved={() => setRevision(value => value + 1)} /></div>
        <div hidden={loading||!!error}><DataTable
          data={officiels}
          renderMobileCard={item => <ActorMobileCard actor={item} kind="officiels" editAction={<ActorEditor kind="officiels" canEdit={canEdit} actor={item as unknown as ActorRecord} iconOnly onSaved={() => setRevision(value => value + 1)} />} />}
          columns={columns}
          filters={filters}
          tableClassName="table-fixed"
          actionsClassName="w-[6%]"
          searchPlaceholder="Rechercher par licence, nom…"
          searchableKeys={["licenceDisplay", "nomComplet", "sexe", "idNational", "idFiba", "statut"]}
          detailHref={(item) => `/dashboard/officiels/${encodeURIComponent(item.id)}`}
          idKey="__key"
          renderActions={item => <ActorEditor kind="officiels" canEdit={canEdit} actor={item as unknown as ActorRecord} iconOnly onSaved={() => setRevision(value => value + 1)} />}
        /></div>
      </div>
    </div>
  )
}
