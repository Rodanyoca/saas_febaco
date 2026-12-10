import { protectedRoute } from "@/lib/auth/guard"
import{NextResponse}from"next/server";import{getSessionUser}from"@/lib/auth-session";import{createActorLicense,listActorLicenses,listActorLicenseHistory}from"@/lib/actor-licences";import{actorLicenseFailure}from"./_response"
export const dynamic="force-dynamic"
async function GETHandler(request:Request){if(!await getSessionUser())return NextResponse.json({error:{message:"Authentification requise."}},{status:401});try{const q=new URL(request.url).searchParams;if(q.has("actorId"))return NextResponse.json(await listActorLicenseHistory(q.get("type")||"",q.get("actorId")||""));return NextResponse.json(await listActorLicenses({search:q.get("recherche")||"",typeId:q.get("type")||"",status:q.get("statut")||"",cycleId:q.get("cycle")||"",deliveryFrom:q.get("delivrance_debut")||"",deliveryTo:q.get("delivrance_fin")||"",expiryFrom:q.get("expiration_debut")||"",expiryTo:q.get("expiration_fin")||"",dueDays:q.has("echeance")?Number(q.get("echeance")):undefined}))}catch(e){return actorLicenseFailure(e)}}
async function POSTHandler(request:Request){const user=await getSessionUser();if(!user)return NextResponse.json({error:{message:"Authentification requise."}},{status:401});if(user.role!=="federal")return NextResponse.json({error:{message:"Action réservée au niveau fédéral."}},{status:403});try{return NextResponse.json({license:await createActorLicense(await request.json())},{status:201})}catch(e){return actorLicenseFailure(e)}}

export const GET = protectedRoute(GETHandler)
export const POST = protectedRoute(POSTHandler)
