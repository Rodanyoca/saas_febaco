import { ComingSoonPage } from "@/components/dashboard/coming-soon-page"
import { unavailableModules } from "@/lib/module-availability"

export default async function Page({ searchParams }: { searchParams: Promise<{ module?: string }> }) {
  const { module: id } = await searchParams
  return <ComingSoonPage module={unavailableModules.find(module => module.id === id) || unavailableModules[0]} />
}
