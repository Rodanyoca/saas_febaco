import { createRequire } from "node:module"
import { mkdir, writeFile } from "node:fs/promises"
import { randomBytes, randomUUID, createHash } from "node:crypto"
import { execFileSync } from "node:child_process"
import { resolve } from "node:path"
import { getSheetsReadClient, getSheetsWriteClient } from "../lib/google-clients"
import { hashPassword } from "../lib/auth/password"
import { validateUsersHeaders, validateUserAuthorizationHeaders, validateAuditLogHeaders, parseUser } from "../lib/users/validation"

createRequire(process.cwd()+"/package.json")("@next/env").loadEnvConfig(process.cwd())
const expected = "1Lunm88A0nKU3LtZ_4GggPTZ4Oh3BAYpSFMP2XgNZHnU"
const names = ["USERS", "USER_AUTORISATIONS", "JOURNAL_OPERATIONS"]
const ranges = names.map(name => `'${name}'!A:ZZ`)
const options = { timeout: 15_000, retry: false }
const fingerprint = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex")

async function main() {
  if (process.env.GOOGLE_SHEETS_USERS_ID !== expected) throw new Error("Classeur inattendu")
  const read = getSheetsReadClient(), write = getSheetsWriteClient()
  const metadata = await read.spreadsheets.get({spreadsheetId:expected,fields:"sheets.properties"},options)
  const props = names.map(name => metadata.data.sheets?.find(s=>s.properties?.title?.toUpperCase()===name)?.properties)
  if (props.some(p=>p?.sheetId == null)) throw new Error("Feuille absente")
  const snapshot = await read.spreadsheets.values.batchGet({spreadsheetId:expected,ranges},options)
  const values = names.map((_,i)=>snapshot.data.valueRanges?.[i]?.values ?? [])
  validateUsersHeaders(values[0][0] ?? [])
  validateUserAuthorizationHeaders(values[1][0] ?? [])
  validateAuditLogHeaders(values[2][0] ?? [])
  const count = (rows:unknown[][]) => rows.slice(1).filter(row=>row.some(v=>String(v??"").trim())).length
  console.log(JSON.stringify({mode:"PLAN",usersToRemove:count(values[0]),grantsToReplace:count(values[1]),auditEntriesPreserved:count(values[2]),newAdmin:"tyty@febaco.cd",newAdminStatus:"BLOQUE_PENDING_PASSWORD"}))
  if (!process.argv.includes("--apply")) return
  if (!process.argv.includes("SUPPRIMER-TOUS-LES-USERS-FEBACO")) throw new Error("Confirmation absente")
  if (process.platform !== "win32") throw new Error("Sauvegarde DPAPI Windows requise")
  const directory=resolve(".auth-backups")
  await mkdir(directory,{recursive:true})
  const backup=resolve(directory,`reset-users-${new Date().toISOString().replace(/[:.]/g,"-")}.dpapi`)
  // Current Windows user's DPAPI protects the entire snapshot, including historical secrets.
  execFileSync("powershell.exe",["-NoProfile","-NonInteractive","-Command",'Add-Type -AssemblyName System.Security; [Console]::InputEncoding=[Text.Encoding]::UTF8; $bytes=[Text.Encoding]::UTF8.GetBytes([Console]::In.ReadToEnd()); $protected=[Security.Cryptography.ProtectedData]::Protect($bytes,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser); $roundtrip=[Security.Cryptography.ProtectedData]::Unprotect($protected,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser); if([Convert]::ToBase64String($bytes) -ne [Convert]::ToBase64String($roundtrip)){throw "Backup verification failed"}; $stream=[IO.File]::Open($env:FEBACO_BACKUP_PATH,[IO.FileMode]::CreateNew); try {$stream.Write($protected,0,$protected.Length)} finally {$stream.Dispose()}'],{input:JSON.stringify({spreadsheetId:expected,names,values,createdAt:new Date().toISOString()}),env:{...process.env,FEBACO_BACKUP_PATH:backup},stdio:["pipe","pipe","pipe"]})
  const now=new Date().toISOString(),id=`USR-${randomUUID()}`
  // The discarded random password is never disclosed; operator must set a password before enabling.
  const user:Record<string,string>={id_user:id,nom_complet:"TSHIBANGU TYTY",email:"tyty@febaco.cd",password_hash:await hashPassword(randomBytes(48).toString("base64url")),type_user:"ADMIN",est_super_admin:"TRUE",doit_changer_mot_de_passe:"TRUE",statut:"BLOQUE",date_creation:now,date_modification_mot_de_passe:"",derniere_connexion:"",session_version:"1",date_expiration_acces_temporaire:"",id_ligue:"",id_entente:"",password:"",role:""}
  parseUser(user,2)
  const userHeaders=values[0][0] as string[],grantHeaders=values[1][0] as string[],auditHeaders=values[2][0] as string[]
  const users=[userHeaders,userHeaders.map(h=>user[h]??"")]
  const grants=[grantHeaders,...["AUT-ADM","AUT-SPT"].map(block=>{const row:Record<string,string>={id_user_autorisation:`AUT-${randomUUID()}`,id_user:id,id_bloc_autorisation:block,statut:"ACTIF",date_debut:now.slice(0,10),date_fin:""};return grantHeaders.map(h=>row[h]??"")})]
  const audit:Record<string,string>={id_operation:randomUUID(),id_user:"",action:"REINITIALISATION_UTILISATEURS_FEBACO",type_objet:"USER",id_objet:id,date_operation:now,resultat:"SUCCES",request_id:randomUUID(),details_non_sensibles:JSON.stringify({removedUsers:count(values[0]),removedGrants:count(values[1]),newAccountBlocked:true})}
  const latest=await read.spreadsheets.values.batchGet({spreadsheetId:expected,ranges},options)
  if(fingerprint(values)!==fingerprint(names.map((_,i)=>latest.data.valueRanges?.[i]?.values??[])))throw new Error("Source modifiée depuis la sauvegarde")
  const cells=(rows:unknown[][])=>rows.map(row=>({values:row.map(value=>({userEnteredValue:{stringValue:String(value??"")}}))}))
  // One atomic batch replaces users and grants, preserves headers and appends to audit.
  await write.spreadsheets.batchUpdate({spreadsheetId:expected,requestBody:{requests:[
    ...[users,grants].map((rows,i)=>({updateCells:{range:{sheetId:props[i]!.sheetId!,startRowIndex:0,endRowIndex:props[i]!.gridProperties!.rowCount!,startColumnIndex:0,endColumnIndex:props[i]!.gridProperties!.columnCount!},rows:cells(rows),fields:"userEnteredValue"}})),
    {updateCells:{range:{sheetId:props[2]!.sheetId!,startRowIndex:values[2].length,endRowIndex:values[2].length+1,startColumnIndex:0,endColumnIndex:auditHeaders.length},rows:cells([auditHeaders.map(h=>audit[h]??"")]),fields:"userEnteredValue"}},
  ]}},options)
  const confirmed=await read.spreadsheets.values.batchGet({spreadsheetId:expected,ranges},options)
  const actual=names.map((_,i)=>confirmed.data.valueRanges?.[i]?.values??[])
  if(count(actual[0])!==1||count(actual[1])!==2||actual[0][1]?.[userHeaders.indexOf("id_user")]!==id||count(actual[2])!==count(values[2])+1)throw new Error("Relecture non confirmée")
  await writeFile(resolve(directory,"latest-reset.json"),JSON.stringify({id,email:user.email,backup,status:"BLOQUE",createdAt:now},null,2),{mode:0o600})
  console.log(JSON.stringify({mode:"APPLIED_VERIFIED",users:1,grants:2,newAdminId:id,status:"BLOQUE",backup}))
}
main().catch(()=>{console.error("Opération refusée ou non confirmée. Aucun secret affiché ; vérifier l'état avant reprise.");process.exitCode=1})
