"use client"
import { useParams, useRouter } from "next/navigation"
import { TerritorialProfileView } from "@/components/dashboard/territorial-profile-view"
export default function Page() {
  const params = useParams<{ id: string }>(), router = useRouter()
  return <TerritorialProfileView kind="ententes" id={params.id} onBack={() => router.push("/dashboard/ententes")} />
}