import { protectedRoute } from "@/lib/auth/guard"
import { handleTerritorialWrite } from "@/app/api/_territorial-write"
import { handleTerritorialRead } from "@/app/api/_territorial-read"
async function GETHandler(_request: Request, { params }: { params: Promise<{ id: string }> }) { return handleTerritorialRead("ligues", (await params).id) }
async function PUTHandler(request: Request, { params }: { params: Promise<{ id: string }> }) { return handleTerritorialWrite(request, "ligues", "update", decodeURIComponent((await params).id)) }

export const PUT = protectedRoute(PUTHandler)
export const GET = protectedRoute(GETHandler)
