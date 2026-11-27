import { protectedRoute } from "@/lib/auth/guard"
import { handleTerritorialWrite } from "@/app/api/_territorial-write"
import { handleTerritorialRead } from "@/app/api/_territorial-read"
async function GETHandler(_request: Request, { params }: { params: Promise<{ id: string }> }) { return handleTerritorialRead("ententes", (await params).id) }
async function PUTHandler(request: Request, { params }: { params: Promise<{ id: string }> }) { return handleTerritorialWrite(request, "ententes", "update", (await params).id) }
export const GET = protectedRoute(GETHandler)
export const PUT = protectedRoute(PUTHandler)