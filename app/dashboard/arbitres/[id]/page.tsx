"use client"

import { useParams, useRouter } from "next/navigation"
import { useEffect, useMemo, useState } from "react"
import { ArrowLeft, Camera, Contact, Fingerprint, Flag, Info } from "lucide-react"
import { Header } from "@/components/dashboard/header"
import { DetailCard } from "@/components/dashboard/detail-card"
import { StatusBadge } from "@/components/dashboard/status-badge"
import { ActorEditor } from "@/components/dashboard/actor-editor"
import { ActorLicenseHistoryTable } from "@/components/dashboard/actor-license-history-table"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { AvatarUploadModal } from "@/components/dashboard/avatar-upload-modal"
import { TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ActorDetailTabs as Tabs, ActorDetailTabsContent as TabsContent } from "@/components/dashboard/actor-detail-tabs"
import { Arbitre } from "@/lib/models"

function initials(prenom?: string, nom?: string): string {
  const p = String(prenom ?? "").trim()
  const n = String(nom ?? "").trim()
  const a = p ? p[0] : ""
  const b = n ? n[0] : ""
  const v = `${a}${b}`.toUpperCase()
  return v || "AR"
}

export default function ArbitreDetailPage() {
  const params = useParams()
  const router = useRouter()
  const idParam = useMemo(() => {
    const raw = (params as { id?: string | string[] })?.id
    return Array.isArray(raw) ? raw[0] : raw
  }, [params])

  const [arbitres, setArbitres] = useState<Arbitre[]>([])
  const [loading, setLoading] = useState(true)
  const [readError, setReadError] = useState(false), [revision, setRevision] = useState(0)
  const [localAvatarUrl, setLocalAvatarUrl] = useState<string | null>(null)
  const [avatarModalOpen, setAvatarModalOpen] = useState(false)

  useEffect(() => {
    let canceled = false
    const controller = new AbortController()
    setLoading(true); setReadError(false)
    ;(async () => {
      try {
        if (!idParam) return
        const res = await fetch(`/api/arbitres?id=${encodeURIComponent(idParam)}`, { cache: "no-store", signal: controller.signal })
        const json = await res.json()
        if (!res.ok) throw new Error("Lecture indisponible")
        if (!canceled) {
          setArbitres(Array.isArray(json?.arbitres) ? json.arbitres : [])
        }
      } catch {
        if (!canceled) setReadError(true)
      } finally {
        if (!canceled) setLoading(false)
      }
    })()

    return () => {
      canceled = true
      controller.abort()
    }
  }, [idParam, revision])

  async function reloadArbitres() {
    const res = await fetch(`/api/arbitres?id=${encodeURIComponent(idParam ?? "")}`, { cache: "no-store" })
    const json = await res.json()
    if (!res.ok) { setReadError(true); return }
    setArbitres(Array.isArray(json?.arbitres) ? json.arbitres : [])
  }

  const arbitre = useMemo(() => {
    if (!idParam) return undefined
    return arbitres.find(
      (a) => String(a.id) === String(idParam) || String((a as unknown as { __key?: unknown }).__key) === String(idParam)
    )
  }, [arbitres, idParam])

  const avatarSrc = localAvatarUrl || arbitre?.avatarUrl || null

  if (readError) return <div><Header title="Fiche indisponible" /><div role="alert" className="space-y-4 p-6"><p>La fiche n’a pas pu être chargée. Réessayez dans un instant.</p><Button variant="outline" onClick={()=>router.back()}>Retour à la liste</Button><Button onClick={()=>setRevision(value=>value+1)}>Réessayer</Button></div></div>

  if (loading) {
    return (
      <div className="flex flex-col">
        <Header title="Chargement..." />
        <div className="flex-1 p-6">
          <p className="text-muted-foreground">Chargement de la fiche arbitre.</p>
        </div>
      </div>
    )
  }

  if (!arbitre) {
    return (
      <div className="flex flex-col">
        <Header title="Arbitre non trouve" />
        <div className="flex-1 p-6">
          <p className="text-muted-foreground">L'arbitre demande n'existe pas.</p>
          <Button onClick={() => router.back()} className="mt-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Retour
          </Button>
        </div>
      </div>
    )
  }

  const nomComplet = arbitre.nomComplet || `${arbitre.prenom} ${arbitre.nom}`.trim()

  return (
    <div className="flex flex-col">
      <Header title={`Fiche Arbitre: ${nomComplet}`} />

      <div className="min-w-0 flex-1 space-y-6 p-4 sm:p-6">
        <div className="flex flex-wrap justify-between gap-3"><Button variant="outline" onClick={() => router.back()}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Retour a la liste
        </Button><ActorEditor kind="arbitres" actor={arbitre as unknown as Record<string,string>} onSaved={(saved)=>setArbitres([saved as unknown as Arbitre])}/></div>

        <Card>
          <CardContent className="p-4 sm:p-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row">
              <div className="flex min-w-0 items-center gap-4">
                <Avatar className="size-20 shrink-0">
                  <AvatarImage src={avatarSrc || undefined} alt={nomComplet} />
                  <AvatarFallback className="text-lg">{initials(arbitre.prenom, arbitre.nom)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <h2 className="break-words text-2xl font-bold">{nomComplet}</h2>
                  <p className="text-muted-foreground">{arbitre.grade || arbitre.idNational || arbitre.id}</p>
                  <div className="mt-2">
                    <StatusBadge status={arbitre.statut} />
                  </div>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm text-muted-foreground">ID</p>
                <p className="font-mono font-medium">{arbitre.id || "-"}</p>
                <div className="mt-3 flex justify-end">
                  <Button type="button" variant="outline" size="sm" onClick={() => setAvatarModalOpen(true)}>
                    <Camera className="mr-2 h-4 w-4" />
                    Ajouter la photo
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <AvatarUploadModal
          open={avatarModalOpen}
          onOpenChange={setAvatarModalOpen}
          title="Ajouter la photo"
          description="Verifie les informations avant de confirmer la photo."
          currentImageUrl={avatarSrc}
          fallbackText={initials(arbitre.prenom, arbitre.nom)}
          verificationFields={[
            { label: "Nom", value: nomComplet },
            { label: "Sexe", value: arbitre.sexe === "M" ? "Masculin" : "Feminin" },
          ]}
          dateNaissanceForAge={arbitre.dateNaissance}
          onConfirm={(url) => setLocalAvatarUrl(url)}
          onConfirmFile={async (file) => {
            const formData = new FormData()
            formData.append("file", file)
            formData.append("entityType", "arbitre")
            formData.append("entityId", String(arbitre.id))

            const res = await fetch("/api/upload/avatar", {
              method: "POST",
              body: formData,
            })

            const json = await res.json()
            if (!res.ok) {
              throw new Error(String(json?.error ?? "Upload avatar echoue"))
            }

            const url = String(json?.avatarUrl ?? "")
            if (!url) {
              throw new Error("Upload avatar echoue")
            }

            setLocalAvatarUrl(url)
            await reloadArbitres()
            return url
          }}
        />

        <Tabs key={arbitre.id} defaultValue="general" className="gap-4">
          <TabsList className="grid h-auto w-full grid-cols-2">
            <TabsTrigger value="general">Général</TabsTrigger>
            <TabsTrigger value="licences">Licences</TabsTrigger>
          </TabsList>
          <TabsContent value="general">
            <div className="grid gap-6 md:grid-cols-2">
              <DetailCard
                title="Identite"
                icon={Flag}
                fields={[
                  { label: "Nom complet", value: nomComplet },
                  { label: "Sexe", value: arbitre.sexe === "M" ? "Masculin" : "Feminin" },
                  { label: "Date de naissance", value: arbitre.dateNaissance },
                  { label: "Lieu de naissance", value: arbitre.lieuNaissance },
                  { label: "Nationalite", value: arbitre.nationalite },
                ]}
              />

              <DetailCard
                title="Identifiants"
                icon={Fingerprint}
                fields={[
                  { label: "ID", value: arbitre.id },
                  { label: "ID national", value: arbitre.idNational },
                  { label: "ID FIBA", value: arbitre.idFiba },
                  { label: "Grade", value: arbitre.grade },
                  { label: "Statut", value: arbitre.statut },
                ]}
              />

              <DetailCard
                title="Contact"
                icon={Contact}
                fields={[
                  { label: "Telephone", value: arbitre.telephone },
                  { label: "Email", value: arbitre.email },
                  { label: "Adresse", value: arbitre.adresse },
                ]}
              />
              <DetailCard
                title="Observations"
                icon={Info}
                fields={[{ label: "Remarques", value: arbitre.observations || "Aucune remarque enregistrée" }]}
              />
            </div>
          </TabsContent>
          <TabsContent value="licences">
            <ActorLicenseHistoryTable actorId={arbitre.id} typeId="TAC004" />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
