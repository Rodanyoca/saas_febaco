"use client"
import { Shield } from "lucide-react"
import { DetailCard } from "@/components/dashboard/detail-card"
import type { StructureContact } from "@/lib/territorial-profile"

export function StructureContacts({ contacts, available }: { contacts: StructureContact[]; available: boolean }) {
  return <DetailCard title="Responsables et contacts" icon={Shield} fields={!available
    ? [{ label: "Lecture", value: "Les responsables sont momentanément indisponibles." }]
    : !contacts.length ? [{ label: "Désignations", value: "Aucun responsable désigné" }]
    : contacts.flatMap(contact => [{ label: contact.role, value: contact.nom }, ...(contact.reference ? [{ label: "Référence introuvable", value: contact.reference }] : []), { label: "Téléphone", value: contact.telephone }, { label: "E-mail", value: contact.email }])} />
}
