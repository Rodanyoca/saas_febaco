import { protectedRoute } from "@/lib/auth/guard"
import { NextResponse } from "next/server"
import { pickFirst, readSheetRows } from "@/lib/google-sheets"
import { getSessionUser } from "@/lib/auth-session"
import { scopeFromSession } from "@/lib/auth-scope"
import { handleTerritorialWrite } from "@/app/api/_territorial-write"
import { getReferenceMap } from "@/lib/territorial"
import { buildDrivePublicUrl } from "@/lib/google-drive-url"

export const dynamic = "force-dynamic"

async function POSTHandler(request: Request) { return handleTerritorialWrite(request, "clubs", "create") }

async function GETHandler() {
  try {
    const user = await getSessionUser()
    if (!user) {
      return NextResponse.json({ error: "Non authentifie." }, { status: 401 })
    }

    const scope = scopeFromSession(user)
    const [rows,ententeRows,ligueRows,categories,villes,sexes] = await Promise.all([readSheetRows({ block: "structure", sheet: "clubs", range: "A:ZZ" }),readSheetRows({block:"structure",sheet:"ENTENTES",range:"A:M"}),readSheetRows({block:"structure",sheet:"LIGUES",range:"A:K"}),getReferenceMap("CATEGORIES_CLUB"),getReferenceMap("VILLES"),getReferenceMap("SEXES")])
    const ententes=new Map(ententeRows.map(row=>[row.id_entente,row])), ligues=new Map(ligueRows.map(row=>[row.id_ligue,row]))

    const filteredRows =
      scope.role === "federal"
        ? rows
        : rows.filter((row) => {
            if (scope.role === "ligue") {
              const ligueId = ententes.get(pickFirst(row, ["id_entente"]))?.id_ligue
              return String(ligueId ?? "") === scope.ligueId
            }
            const ententeId = pickFirst(row, ["id_entente"])
            return String(ententeId ?? "") === scope.ententeId
          })

    const clubs = filteredRows.map((row, index) => {
      const id = pickFirst(row, ["id_club"])
      const nom = pickFirst(row, ["nom_club"])
      const categorie = pickFirst(row, ["id_categorie_club", "categorie", "id_categorie"])
      const villeId = pickFirst(row, ["id_ville"])
      const sexeId = pickFirst(row, ["id_sexe"])
      const dateAffiliation = pickFirst(row, ["date_affiliation", "date_affiliation_club"])
      const ententeId = pickFirst(row, ["id_entente"])
      const ententeRow=ententes.get(ententeId)
      const entente = pickFirst(ententeRow || {}, ["nom_entente", "sigle_entente", "pseudo_entente"]) || `Entente introuvable (${ententeId || "sans référence"})`
      const ententePseudo = pickFirst(ententeRow || {}, ["pseudo_entente", "sigle_entente"]) || (ententeRow ? "Pseudo non renseigné" : entente)
      const ligueId = ententeRow?.id_ligue || ""
      const ligueRow = ligues.get(ligueId)
      const ligue = pickFirst(ligueRow || {}, ["nom_ligue", "sigle_ligue", "pseudo_ligue"]) || "Ligue introuvable"
      const liguePseudo = pickFirst(ligueRow || {}, ["pseudo_ligue", "sigle_ligue"]) || (ligueRow ? "Pseudo non renseigné" : ligue)
      const statut = pickFirst(row, ["statut"])
      const observation = pickFirst(row, ["observations"])
      const logoDriveId = pickFirst(row, ["logo_drive_id"])
      const logoDriveUrl = pickFirst(row, ["logo_drive_url"])

      const fallbackId = `row_${index + 2}`
      const __key = `${id || fallbackId}__${index + 2}`

      return {
        ...row,
        __key,
        id: id || fallbackId,
        ligueId: ligueId || "",
        ententeId: ententeId || "",
        ligueKey: ligueId || ligue || "",
        ententeKey: ententeId || entente || "",
        nom: nom || "-",
        sigle: pickFirst(row, ["sigle_club"]) || "-",
        categorie: categories.get(categorie) || categorie || "-",
        villeId: villeId || "",
        ville: pickFirst(row, ["nom_ville", "ville"]) || villes.get(villeId) || villeId || "-",
        sexeId: sexeId || "",
        version: sexes.get(sexeId) || sexeId || "-",
        dateAffiliation: dateAffiliation || "-",
        entente: entente || "-",
        ententePseudo,
        ligue: ligue || "-",
        liguePseudo,
        observation: observation || "",
        logo_drive_id: logoDriveId,
        logo_drive_url: logoDriveUrl,
        logoUrl: logoDriveId ? buildDrivePublicUrl(logoDriveId) : logoDriveUrl,
        statut: statut || "-",
        nombreEquipes: 0,
        nombreAthletes: 0,
      }
    })

    return NextResponse.json({ clubs })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error"
    return NextResponse.json({ clubs: [], error: message }, { status: 500 })
  }
}

export const POST = protectedRoute(POSTHandler)
export const GET = protectedRoute(GETHandler)
