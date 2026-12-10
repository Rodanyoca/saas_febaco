"use client"

import { createContext, useContext, useState, type ComponentProps } from "react"
import { Tabs, TabsContent } from "@/components/ui/tabs"

const ActorTabsContext = createContext<{ active: string; visited: ReadonlySet<string> } | null>(null)

/** Page-local lifetime: load a panel on first visit and retain it until leaving this actor. */
export function ActorDetailTabs({ defaultValue = "general", initialVisited = [], onValueChange, children, ...props }: Omit<ComponentProps<typeof Tabs>, "value"> & { initialVisited?: string[] }) {
  const [active, setActive] = useState(defaultValue)
  const [visited, setVisited] = useState(() => new Set([defaultValue, ...initialVisited]))
  return <ActorTabsContext.Provider value={{ active, visited }}>
    <Tabs {...props} value={active} onValueChange={value => {
      setActive(value)
      setVisited(previous => previous.has(value) ? previous : new Set([...previous, value]))
      onValueChange?.(value)
    }}>{children}</Tabs>
  </ActorTabsContext.Provider>
}

export function ActorDetailTabsContent({ value, ...props }: ComponentProps<typeof TabsContent>) {
  const context = useContext(ActorTabsContext)
  if (!context) throw new Error("ActorDetailTabsContent requires ActorDetailTabs")
  if (!context.visited.has(value)) return null
  return <TabsContent {...props} value={value} forceMount hidden={context.active !== value} />
}
