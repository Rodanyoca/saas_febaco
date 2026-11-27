"use client"

import { useEffect, useMemo, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Contact, Info, User } from "lucide-react"
import { ActorEditor, type ActorRecord } from "@/components/dashboard/actor-editor"
import { DetailCard } from "@/components/dashboard/detail-card"
import { Header } from "@/components/dashboard/header"
import { Button } from "@/components/ui/button"

export default function AutreDetailPage() {
  const params = useParams()
  const router = useRouter()
  const id = useMemo(() => Array.isArray(params.id) ? params.id[0] : String(params.id ?? ""), [params])
  const [actor, setActor] = useState<ActorRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const [readError, setReadError] = useState(false), [revision, setRevision] = useState(0)

  useEffect(() => {
    const controller=new AbortController();setLoading(true);setReadError(false)
    void (async()=>{try{
      const response=await fetch(`/api/autres?id=${encodeURIComponent(id)}`,{cache:"no-store",signal:controller.signal})
      const json=await response.json();if(!response.ok)throw new Error("Lecture impossible")
      if(!controller.signal.aborted)setActor(json.autres?.find((row:ActorRecord)=>row.id===id)??null)
    }catch{if(!controller.signal.aborted)setReadError(true)}finally{if(!controller.signal.aborted)setLoading(false)}})()
    return ()=>controller.abort()
  },[id,revision])

  if(readError)return <><Header title="Fiche indisponible"/><div role="alert" className="space-y-4 p-6"><p>La fiche n’a pas pu être chargée.</p><Button variant="outline" onClick={()=>router.back()}>Retour à la liste</Button><Button onClick={()=>setRevision(value=>value+1)}>Réessayer</Button></div></>
  if (loading) return <><Header title="Chargement…" /><p className="p-6">Chargement de la fiche.</p></>
  if (!actor) return <><Header title="Acteur non trouvé" /><div className="p-6"><Button onClick={() => router.back()}><ArrowLeft />Retour</Button></div></>

  return <div className="flex flex-col">
    <Header title={actor.nom_complet} />
    <div className="space-y-6 p-6">
      <div className="flex justify-between gap-3">
        <Button variant="outline" onClick={() => router.back()}><ArrowLeft />Retour à la liste</Button>
        <ActorEditor kind="autres" actor={actor} onSaved={setActor} />
      </div>
      <div className="grid gap-6 md:grid-cols-2">
            <DetailCard title="Identité" icon={User} fields={[{ label: "Identifiant", value: actor.id }, { label: "Nom complet", value: actor.nom_complet }, { label: "Rôle", value: actor.role }, { label: "Sexe", value: actor.sexe }, { label: "Date de naissance", value: actor.date_de_naissance }, { label: "Nationalité", value: actor.nationalite }, { label: "Type", value: actor.id_type_autre_acteur }, { label: "Statut", value: actor.statut }]} />
            <DetailCard title="Coordonnées" icon={Contact} fields={[{ label: "Téléphone", value: actor.telephone }, { label: "Courriel", value: actor.email }, { label: "Adresse", value: actor.adresse }]} />
            <DetailCard title="Observations" icon={Info} fields={[{ label: "Remarques", value: actor.observations }]} />
      </div>
    </div>
  </div>
}
