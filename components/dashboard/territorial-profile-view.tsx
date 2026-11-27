"use client"
import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowLeft, Building2, Layers, MapPin, Network, Pencil, RefreshCw, Shield, ShieldCheck, Users } from "lucide-react"
import { Header } from "@/components/dashboard/header"
import { DetailCard } from "@/components/dashboard/detail-card"
import { DataTable, type Column } from "@/components/dashboard/data-table"
import { StatCard } from "@/components/dashboard/stat-card"
import { StructureContacts } from "@/components/dashboard/structure-contacts"
import { StatusBadge } from "@/components/dashboard/status-badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { ProfileKind, TerritorialProfile, TerritorialRecord } from "@/lib/territorial-profile"

export function TerritorialProfileView({ kind, id, onBack, onEdit }: { kind: Exclude<ProfileKind, "clubs">; id: string; onBack: () => void; onEdit?: (row: TerritorialRecord) => void }) {
  const [data, setData] = useState<(TerritorialProfile & { canEdit: boolean }) | null>(null)
  const [error, setError] = useState("")
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    setData(null); setError("")
    void fetch(`/api/${kind}/${encodeURIComponent(id)}`, { signal: controller.signal, cache: "no-store" }).then(async response => {
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || "Lecture impossible.")
      if (!controller.signal.aborted) setData(payload)
    }).catch(cause => { if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Lecture impossible.") })
    return () => controller.abort()
  }, [kind, id, attempt])
  if (error) return <><Header title="Structure indisponible" /><main className="space-y-4 p-6"><p role="alert" className="text-destructive">{error}</p><Button variant="outline" onClick={onBack}><ArrowLeft />Retour à la liste</Button><Button onClick={() => setAttempt(value => value + 1)}><RefreshCw />Réessayer</Button></main></>
  if (!data) return <><Header title="Chargement…" /><p role="status" className="p-6 text-muted-foreground">Chargement de la structure…</p></>
  const entity = data.entity, singular = kind === "ligues" ? "Ligue" : "Entente"
  const columns: Column<TerritorialRecord>[] = [{ key: "id", header: "ID", className: "font-mono text-sm" }, { key: "nom", header: "Nom", className: "font-medium" }, { key: "ville", header: "Ville" }, { key: "statut", header: "Statut", render: row => <StatusBadge status={row.statut} /> }]
  return <><Header title={`Fiche ${singular} : ${entity.nom}`} subtitle={kind === "ligues" ? entity.province : entity.ligue} /><main className="space-y-6 p-4 sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-3"><Button variant="outline" onClick={onBack}><ArrowLeft />Retour à la liste</Button>{data.canEdit ? onEdit ? <Button onClick={() => onEdit(entity)}><Pencil />Modifier</Button> : <Button asChild><Link href={`/dashboard/${kind}?edit=${encodeURIComponent(id)}`}><Pencil />Modifier</Link></Button> : null}</div>
    <div className="grid gap-6 lg:grid-cols-2"><DetailCard title="Informations générales" icon={kind === "ententes" ? Shield : MapPin} fields={[
      { label: `ID ${singular}`, value: entity.id }, { label: "Nom", value: entity.nom }, { label: kind === "ententes" ? "Pseudo" : "Sigle", value: kind === "ententes" ? entity.pseudo_entente || entity.sigle_entente : entity.sigle_ligue },
      ...(kind === "ligues" ? [{ label: "Province", value: entity.province }, { label: "Ville", value: data.relatedCities }, { label: "Année de création", value: entity.anneeCreation }, { label: "Date d’affiliation", value: entity.dateAffiliation }, { label: "Téléphone", value: entity.telephone }, { label: "E-mail", value: entity.email }] : [{ label: "Ville", value: entity.ville }]),
      { label: "Statut", value: entity.statut },
    ]} />{kind === "ententes" ? <DetailCard title="Coordonnées et reconnaissance" icon={ShieldCheck} fields={[
      { label: "Téléphone", value: entity.telephone }, { label: "E-mail", value: entity.email }, { label: "Date de création", value: entity.date_creation }, { label: "Date de reconnaissance", value: entity.date_reconnaissance },
    ]} /> : <StructureContacts contacts={data.contacts} available={data.contactsAvailable} />}</div>
    <Card className="gap-0 py-3"><CardContent className="px-4"><dl className="flex items-center gap-4 text-sm"><dt className="shrink-0 font-medium">Observations</dt><dd className="min-w-0 flex-1 truncate text-muted-foreground" title={entity.observations || undefined}>{entity.observations || "Non renseigné"}</dd></dl></CardContent></Card>
    <div className="grid gap-4 sm:grid-cols-3">{kind === "ligues" ? <StatCard title="Ententes liées" value={data.ententes.length} icon={Network} /> : null}<StatCard title="Clubs liés" value={data.clubs.length} icon={kind === "ententes" ? Shield : Building2} /><StatCard title="Équipes liées" value={data.equipes.length} icon={Layers} />{kind === "ententes" ? <StatCard title="Athlètes liés" value={data.athleteCount ?? "—"} detail={data.athleteCount == null ? "Données momentanément indisponibles" : undefined} icon={Users} /> : null}</div>
    {kind === "ligues" ? <Card><CardHeader><CardTitle>Ententes liées</CardTitle></CardHeader><CardContent><DataTable data={data.ententes} columns={columns} detailHref={row => `/dashboard/ententes/${encodeURIComponent(row.id)}`} /></CardContent></Card> : null}
    <Card><CardHeader><CardTitle>Clubs liés</CardTitle></CardHeader><CardContent><DataTable data={data.clubs} columns={[...columns.slice(0, 3), { key: "categorie", header: "Catégorie" }, { key: "equipeCount", header: "Équipes" }, columns[3]]} detailHref={row => `/dashboard/clubs/${encodeURIComponent(row.id)}`} /></CardContent></Card>
    <Card><CardHeader><CardTitle>Équipes liées</CardTitle></CardHeader><CardContent><DataTable data={data.equipes} columns={[{ key: "id", header: "ID Équipe" }, { key: "nom", header: "Équipe" }, { key: "club", header: "Club" }, { key: "categorie", header: "Catégorie" }, { key: "genre", header: "Sexe" }, columns[3]]} detailHref={row => `/dashboard/equipes/${encodeURIComponent(row.id)}`} /></CardContent></Card>
  </main></>
}
