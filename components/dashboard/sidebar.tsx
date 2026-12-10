"use client"

import { useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { usePathname } from "next/navigation"
import { getUnavailableModule } from "@/lib/module-availability"
import { cn } from "@/lib/utils"
import {
  LayoutDashboard,
  MapPin,
  Building2,
  Shield,
  Users,
  UserCog,
  Flag,
  BadgeCheck,
  Stethoscope,
  CreditCard,
  Trophy,
  Calendar,
  FileText,
  Globe,
  Settings,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
} from "lucide-react"

type NavItem = { name: string; href: string; icon: React.ComponentType<{ className?: string }>; disabled?: boolean; badge?: string; exact?: boolean }

const navigationDashboard: NavItem[] = [
  { name: "Tableau de bord", href: "/dashboard", icon: LayoutDashboard },
]

const navigationTerritoriale: NavItem[] = [
  { name: "Ligues", href: "/dashboard/ligues", icon: MapPin },
  { name: "Ententes", href: "/dashboard/ententes", icon: Building2 },
  { name: "Clubs", href: "/dashboard/clubs", icon: Shield },
]

const navigationActeurs: NavItem[] = [
  { name: "Athlètes", href: "/dashboard/athletes", icon: Users },
  { name: "Entraîneurs", href: "/dashboard/coachs", icon: UserCog },
  { name: "Arbitres", href: "/dashboard/arbitres", icon: Flag },
  { name: "Médecins", href: "/dashboard/medecins", icon: Stethoscope },
  { name: "Officiels", href: "/dashboard/officiels", icon: BadgeCheck },
  { name: "Autres acteurs", href: "/dashboard/autres", icon: Users },
]

const navigationCompetition: NavItem[] = [
  { name: "Compétitions", href: "/dashboard/competitions", icon: Trophy },
]

const navigationLicences: NavItem[] = [
  { name: "Athlètes", href: "/dashboard/licences", icon: CreditCard, exact: true },
  { name: "Entourage", href: "/dashboard/licences/entourage", icon: UserCog },
]

const navigationEquipeNationale: NavItem[] = [
  { name: "Équipes nationales", href: "/equipes-nationales", icon: Flag },
]

const navigationAdministration: NavItem[] = [
  { name: "Activités", href: "/dashboard/activites", icon: Calendar },
  { name: "Documents", href: "/dashboard/documents", icon: FileText },
]

const navigationSiteWeb: NavItem[] = [
  { name: "Site web", href: "/dashboard/site-web", icon: Globe, disabled: true },
]

function NavLink({ item, collapsed, pathname }: { item: NavItem; collapsed: boolean; pathname: string }) {
  const unavailable=getUnavailableModule(item.href)
  if (item.disabled || unavailable) return (
    <div
      role="link"
      tabIndex={0}
      aria-label={`${item.name} — Bientôt disponible`}
      aria-disabled="true"
      title={collapsed ? `${item.name} — Bientôt disponible` : undefined}
      className="flex cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-sidebar-muted opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
    >
      <item.icon className="h-5 w-5 flex-shrink-0" />
      {!collapsed && <span className="min-w-0"><span className="block truncate">{item.name}</span><span className="block text-[10px] font-normal">Bientôt disponible</span></span>}
    </div>
  )
  const isDashboardRoot = item.href === "/dashboard"
  const isActive = isDashboardRoot
    ? pathname === "/dashboard"
    : pathname === item.href || (!item.exact && pathname.startsWith(item.href + "/"))

  return (
    <Link
      key={item.name}
      aria-current={isActive ? "page" : undefined}
      href={item.href}
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
        isActive
          ? "bg-sidebar-primary text-sidebar-primary-foreground"
          : "text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-foreground"
      )}
      title={collapsed ? item.name : undefined}
    >
      <item.icon className="h-5 w-5 flex-shrink-0" />
      {!collapsed && <span>{item.name}</span>}
    </Link>
  )
}

function NavGroup({
  title,
  items,
  open,
  setOpen,
  collapsed,
  pathname,
}: {
  title: string
  items: NavItem[]
  open: boolean
  setOpen: (v: boolean) => void
  collapsed: boolean
  pathname: string
}) {
  if (collapsed) {
    return (
      <>
        {items.map((item) => (
          <NavLink key={item.name} item={item} collapsed={collapsed} pathname={pathname} />
        ))}
      </>
    )
  }

  return (
    <div className="space-y-1">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-foreground"
      >
        <span className="uppercase tracking-wide">{title}</span>
        {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
      </button>
      {open ? (
        <div className="pl-2 space-y-1">
          {items.map((item) => (
            <NavLink key={item.name} item={item} collapsed={collapsed} pathname={pathname} />
          ))}
        </div>
      ) : null}
    </div>
  )
}

export function Sidebar() {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)
  const [openTerritoriale, setOpenTerritoriale] = useState(true)
  const [openActeurs, setOpenActeurs] = useState(true)
  const [openCompetition, setOpenCompetition] = useState(true)
  const [openLicences, setOpenLicences] = useState(true)
  const [openEquipeNationale, setOpenEquipeNationale] = useState(true)
  const [openAdministration, setOpenAdministration] = useState(true)
  const [openSiteWeb, setOpenSiteWeb] = useState(true)

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 h-screen border-r border-sidebar-border bg-sidebar shadow-[16px_0_40px_rgba(1,10,20,0.22)] transition-all duration-300",
        collapsed ? "w-16" : "w-64"
      )}
    >
      <div className="flex h-full min-h-0 flex-col">
        {/* Logo */}
        <div className="relative flex h-16 shrink-0 items-center justify-between border-b border-sidebar-border px-4 after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-gradient-to-r after:from-[#1188c7] after:via-[#f6c515] after:to-[#e23b52]">
          {!collapsed && (
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white overflow-hidden">
                <Image
                  src="/images/logo-febaco.png"
                  alt="Logo FEBACO"
                  width={40}
                  height={40}
                  style={{ width: "100%", height: "100%", objectFit: "contain" }}
                />
              </div>
              <span className="text-lg font-black tracking-[0.12em] text-sidebar-foreground">
                FEBACO
              </span>
            </div>
          )}
          {collapsed && (
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-white overflow-hidden">
              <Image
                src="/images/logo-febaco.png"
                alt="Logo FEBACO"
                width={40}
                height={40}
                style={{ width: "100%", height: "100%", objectFit: "contain" }}
              />
            </div>
          )}
        </div>

        {/* Toggle button */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-3 top-20 flex h-6 w-6 items-center justify-center rounded-full border border-sidebar-border bg-sidebar text-sidebar-muted shadow-md transition-colors hover:border-primary/60 hover:bg-sidebar-accent hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
          aria-label={collapsed ? "Déployer la navigation" : "Réduire la navigation"}
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>

        {/* Navigation */}
        <nav aria-label="Navigation principale" className="min-h-0 flex-1 space-y-1 overflow-y-auto overflow-x-hidden px-2 py-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {navigationDashboard.map((item) => (
            <NavLink key={item.name} item={item} collapsed={collapsed} pathname={pathname} />
          ))}

          <NavGroup
            title="Structure territoriale"
            items={navigationTerritoriale}
            open={openTerritoriale}
            setOpen={setOpenTerritoriale}
            collapsed={collapsed}
            pathname={pathname}
          />

          <NavGroup
            title="Acteurs"
            items={navigationActeurs}
            open={openActeurs}
            setOpen={setOpenActeurs}
            collapsed={collapsed}
            pathname={pathname}
          />

          <NavGroup
            title="Licences"
            items={navigationLicences}
            open={openLicences}
            setOpen={setOpenLicences}
            collapsed={collapsed}
            pathname={pathname}
          />

          <NavGroup
            title="Compétitions"
            items={navigationCompetition}
            open={openCompetition}
            setOpen={setOpenCompetition}
            collapsed={collapsed}
            pathname={pathname}
          />

          <NavGroup
            title="Équipes nationales"
            items={navigationEquipeNationale}
            open={openEquipeNationale}
            setOpen={setOpenEquipeNationale}
            collapsed={collapsed}
            pathname={pathname}
          />

          <NavGroup
            title="Administration"
            items={navigationAdministration}
            open={openAdministration}
            setOpen={setOpenAdministration}
            collapsed={collapsed}
            pathname={pathname}
          />

          <NavGroup
            title="Site web"
            items={navigationSiteWeb}
            open={openSiteWeb}
            setOpen={setOpenSiteWeb}
            collapsed={collapsed}
            pathname={pathname}
          />

          <NavLink item={{name:"Paramètres",href:"/dashboard/parametres",icon:Settings}} collapsed={collapsed} pathname={pathname}/>
        </nav>
      </div>
    </aside>
  )
}
