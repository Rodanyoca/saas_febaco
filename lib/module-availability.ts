export const unavailableModules = [
  { id: "competitions", title: "Compétitions", description: "Gestion des compétitions FEBACO", icon: "competition", paths: ["/competitions", "/competitions-classement", "/competitions-participants", "/competitions-resultats", "/competitions-unites"] },
  { id: "national", title: "Équipes nationales", description: "Sélections et suivi des équipes nationales", icon: "national-team", paths: ["/equipes-nationales", "/equipe-nationale", "/equipe-nationale-selections", "/equipe-nationale-resultats", "/equipe-nationale-participants", "/equipe-nationale-competitions"] },
  { id: "activities", title: "Activités", description: "Gestion des activités fédérales", icon: "activity", paths: ["/activites", "/activities"] },
  { id: "documents", title: "Documents", description: "Gestion documentaire de la FEBACO", icon: "document", paths: ["/documents"] },
  { id: "settings", title: "Paramètres", description: "Paramètres généraux du système", icon: "settings", paths: ["/parametres"] },
] as const

export function getUnavailableModule(pathname: string) {
  const path = pathname.replace(/^\/(?:api|dashboard)(?=\/)/, "")
  return unavailableModules.find(module => module.paths.some(base => path === base || path.startsWith(`${base}/`)))
}

export const unavailableDashboardBlocks = new Set(["competitions", "equipeNationale", "activities", "documents"])
