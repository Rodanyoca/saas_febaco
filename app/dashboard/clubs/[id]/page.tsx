"use client"
import { useEffect, useState } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { Activity, ArrowLeft, CalendarDays, Pencil, Plus, Shield, UserCog, Users } from "lucide-react"
import { Header } from "@/components/dashboard/header"
import { DetailCard } from "@/components/dashboard/detail-card"
import { DataTable, type Column } from "@/components/dashboard/data-table"
import { StatusBadge } from "@/components/dashboard/status-badge"
import { StructureContacts } from "@/components/dashboard/structure-contacts"
import { EquipeFormModal } from "@/components/dashboard/equipe-form-modal"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { Club, Equipe } from "@/lib/models"
import type { StructureContact } from "@/lib/territorial-profile"
import type { ClubActor, ClubActors } from "@/lib/club-actors"

type Profile = { club: Club; equipes: Equipe[]; contacts: StructureContact[]; contactsAvailable: boolean; canEdit: boolean; actors?: ClubActors }
const teamColumns: Column<Equipe>[] = [{ key: "id", header: "ID équipe" }, { key: "nom", header: "Équipe" }, { key: "categorie", header: "Catégorie" }, { key: "genre", header: "Genre" }, { key: "statut", header: "Statut", render: row => <StatusBadge status={row.statut} /> }]
function ActorTable({ title, rows, available, licence = false, fonction = false }: { title: string; rows: ClubActor[]; available: boolean; licence?: boolean; fonction?: boolean }) {
  const columns: Column<ClubActor>[] = [
    ...(licence ? [{ key: "licence", header: "Licence" }] : []), { key: "nom", header: "Nom complet", className: "font-medium" }, { key: "sexe", header: "Sexe" },
    ...(fonction ? [{ key: "fonction", header: "Fonction", render: (row: ClubActor) => row.fonction || "Non renseigné" }] : []),
    { key: "telephone", header: "Téléphone", render: row => row.telephone || "Non renseigné" }, { key: "email", header: "E-mail", className: "break-all", render: row => row.email || "Non renseigné" },
    { key: "statut", header: "Statut acteur", render: row => <StatusBadge status={row.statut} /> },
  ]
  return <Card className="min-w-0" role="region" aria-label={title}><CardHeader><CardTitle>{title}</CardTitle>{available ? <p className="text-sm text-muted-foreground">{rows.length} personne{rows.length > 1 ? "s" : ""} rattachée{rows.length > 1 ? "s" : ""}</p> : null}</CardHeader><CardContent className="min-w-0">{available ? <DataTable data={rows} columns={columns} idKey="id" searchPlaceholder="Rechercher une personne…" /> : <p className="text-sm text-muted-foreground">Les rattachements sont temporairement indisponibles.</p>}</CardContent></Card>
}
export default function ClubDetailPage() {
  const params = useParams(), router = useRouter(), rawId = params?.id, id = Array.isArray(rawId) ? rawId[0] : rawId
  const [data, setData] = useState<Profile | null>(null), [error, setError] = useState(""), [attempt, setAttempt] = useState(0)
  const [modalOpen, setModalOpen] = useState(false), [editing, setEditing] = useState<Equipe | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    setData(null); setError("")
    void fetch(`/api/clubs/${encodeURIComponent(id || "")}`, { signal: controller.signal, cache: "no-store" }).then(async response => {
      const payload = await response.json()
      if (!response.ok || !payload.club) throw Error("Lecture impossible")
      if (!controller.signal.aborted) setData(payload)
    }).catch(() => { if (!controller.signal.aborted) setError("Les données du club sont temporairement indisponibles ou hors de votre périmètre.") })
    return () => controller.abort()
  }, [id, attempt])
  if (error) return <><Header title="Club indisponible" /><main className="space-y-4 p-6"><p role="alert">{error}</p><Button onClick={() => setAttempt(value => value + 1)}>Réessayer</Button><Button variant="outline" onClick={() => router.push("/dashboard/clubs")}>Retour à la liste</Button></main></>
  if (!data) return <><Header title="Chargement…" /><p role="status" className="p-6 text-muted-foreground">Chargement du club…</p></>
  const { club, actors, canEdit } = data, available = actors?.available === true
  const metric = (value: number | undefined) => available && typeof value === "number" ? value.toLocaleString("fr-FR") : "Indisponible"
  const teams = data.equipes.filter(team => team.clubId === club.id)
  return <div className="flex min-w-0 flex-col">
    <Header title={`Fiche Club : ${club.nom}`} subtitle={club.entente || club.ligue} />
    <main className="min-w-0 flex-1 space-y-6 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><Button variant="outline" onClick={() => router.push("/dashboard/clubs")}><ArrowLeft />Retour à la liste</Button>{canEdit ? <Button asChild><Link href={`/dashboard/clubs?edit=${encodeURIComponent(club.id)}`}><Pencil />Modifier</Link></Button> : null}</div>
      <Card><CardContent className="flex items-center gap-4 p-5"><Avatar className="size-20 shrink-0 rounded-xl border bg-background shadow-sm"><AvatarImage src={club.logoUrl || undefined} alt={`Logo de ${club.nom}`} className="object-contain p-2" /><AvatarFallback className="rounded-xl text-lg font-semibold">{club.nom.trim().split(/\s+/).slice(0,2).map(part => part[0]).join("").toUpperCase() || "CL"}</AvatarFallback></Avatar><div className="min-w-0"><h2 className="truncate text-xl font-semibold">{club.nom}</h2><p className="mt-1 font-mono text-sm text-muted-foreground">{club.id}</p></div></CardContent></Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <DetailCard title="Informations générales" icon={Shield} fields={[
          { label: "ID Club", value: club.id }, { label: "Nom du club", value: club.nom }, { label: "Ligue", value: club.ligue }, { label: "Entente", value: club.ententePseudo || club.entente }, { label: "Ville", value: club.ville }, { label: "Statut", value: club.statut },
        ]} />
        <DetailCard title="Affiliation" icon={CalendarDays} fields={[
          { label: "Catégorie", value: club.categorie }, { label: "Sexe", value: club.version }, { label: "Date de création", value: club.dateCreation }, { label: "Date d’affiliation", value: club.dateAffiliation },
        ]} />
      </div>
      <Card className="gap-0 py-3">
        <CardContent className="px-4">
          <dl className="flex items-start gap-4 text-sm">
            <dt className="shrink-0 font-medium">Observations</dt>
            <dd className="min-w-0 flex-1 whitespace-pre-line break-words text-muted-foreground" title={club.observation || undefined}>
              {club.observation || "Non renseigné"}
            </dd>
          </dl>
        </CardContent>
      </Card>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile icon={Users} label="Acteurs rattachés" value={metric(actors?.kpis.total)} detail="Familles disposant d’affiliations FEBACO" />
        <StatTile icon={Users} label="Athlètes" value={metric(actors?.kpis.athletes)} />
        <StatTile icon={UserCog} label="Encadrement" value={metric(actors?.kpis.staff)} detail="Entraîneurs, médecins et officiels" />
        <StatTile icon={Activity} label="Acteurs actifs" value={metric(actors?.kpis.active)} detail="Selon le statut de la fiche acteur" />
      </div>
      <p className="text-sm text-muted-foreground">Personnes liées au club par une affiliation active à la date du jour. Chaque personne est comptée une fois par famille, indépendamment du nombre d’affiliations.</p>
      {!available ? <div role="alert" className="rounded-lg border p-4 text-sm">Les effectifs du club sont temporairement indisponibles.<Button variant="outline" className="ml-3" onClick={() => setAttempt(value => value + 1)}>Réessayer</Button></div> : null}
      {actors?.ignored ? <p role="status" className="text-sm text-muted-foreground">Certaines affiliations invalides ou ambiguës sont exclues des effectifs.</p> : null}
      {actors?.licencesAvailable === false ? <p role="status" className="text-sm text-muted-foreground">Les licences sont temporairement indisponibles. Les effectifs restent affichés.</p> : null}
      <ActorTable title="Athlètes du club" licence rows={actors?.groups.athletes || []} available={available} />
      <ActorTable title="Entraîneurs du club" licence rows={actors?.groups.coachs || []} available={available} />
      <ActorTable title="Médecins du club" rows={actors?.groups.medecins || []} available={available} />
      <ActorTable title="Officiels du club" fonction rows={actors?.groups.officiels || []} available={available} />
      <StructureContacts contacts={data.contacts} available={data.contactsAvailable} />
      <Card className="min-w-0"><CardHeader className="flex flex-wrap items-center justify-between gap-3"><CardTitle>Équipes du club</CardTitle>{canEdit ? <Button size="sm" onClick={() => { setEditing(null); setModalOpen(true) }}><Plus />Créer une équipe</Button> : null}</CardHeader><CardContent className="min-w-0"><DataTable data={teams} columns={teamColumns} idKey="id" searchPlaceholder="Rechercher une équipe…" detailHref={team => `/dashboard/equipes/${encodeURIComponent(team.id)}`} renderActions={canEdit ? team => <Button variant="ghost" size="icon-sm" aria-label={`Modifier ${team.nom}`} onClick={() => { setEditing(team); setModalOpen(true) }}><Pencil /></Button> : undefined} /></CardContent></Card>
      {canEdit ? <EquipeFormModal open={modalOpen} onOpenChange={setModalOpen} clubId={club.id} equipe={editing} onSaved={() => setAttempt(value => value + 1)} /> : null}
      <Card><CardHeader><CardTitle>Compétitions liées au club</CardTitle></CardHeader><CardContent className="text-sm text-muted-foreground">Bientôt disponible</CardContent></Card>
    </main>
  </div>
}
function StatTile({ icon: Icon, label, value, detail }: { icon: React.ComponentType<{className?: string}>; label: string; value: string; detail?: string }) {
  return <Card><CardContent className="flex items-center justify-between gap-3 p-5"><div className="min-w-0"><p className="truncate text-sm text-muted-foreground">{label}</p><p className="mt-1 truncate text-2xl font-bold">{value}</p>{detail ? <p className="mt-1 text-xs text-muted-foreground">{detail}</p> : null}</div><Icon className="h-6 w-6 shrink-0 text-primary" /></CardContent></Card>
}
