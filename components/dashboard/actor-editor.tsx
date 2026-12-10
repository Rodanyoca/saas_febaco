"use client"
import { useCallback, useEffect, useRef, useState } from "react"
import type { ReactNode } from "react"
import { Loader2, Pencil, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select,SelectContent,SelectItem,SelectTrigger,SelectValue } from "@/components/ui/select"
import { Sheet,SheetContent,SheetDescription,SheetFooter,SheetHeader,SheetTitle } from "@/components/ui/sheet"
import { AlertDialog,AlertDialogAction,AlertDialogCancel,AlertDialogContent,AlertDialogDescription,AlertDialogFooter,AlertDialogHeader,AlertDialogTitle } from "@/components/ui/alert-dialog"
import { useToast } from "@/hooks/use-toast"
import { formatCompactDateInput, formatDateForDisplay } from "@/lib/compact-date"
import type { ActorKind } from "@/lib/actors"
import { clearActorListCache } from "@/lib/actor-list-cache"

export type ActorRecord=Record<string,string>
const labels:Record<ActorKind,string>={athletes:"athlète",coachs:"coach",officiels:"officiel",arbitres:"arbitre",medecins:"médecin",autres:"autre acteur"}
const fields=[
  ["nom_complet","Nom complet","text","Identification"],["id_sexe","Sexe","sex","Identification"],["date_de_naissance","Date de naissance","date","Identification"],["lieu_de_naissance","Lieu de naissance","text","Identification"],["nationalite","Nationalité","text","Identification"],["id_national","Identifiant national","text","Identification"],["id_international","Identifiant international","text","Identification"],["statut","Statut","status","Identification"],
  ["telephone","Téléphone","tel","Coordonnées"],["email","Courriel","email","Coordonnées"],["adresse","Adresse","text","Coordonnées"],
  ["numero_passeport","Numéro de passeport","text","Passeport"],["date_de_delivrance_passeport","Date de délivrance","date","Passeport"],["date_expiration_passeport","Date d’expiration","date","Passeport"],
  ["observations","Observations","textarea","Complément"],
  ["entite","Entité","text","Complément"],
  ["role","Rôle","text","Identification"],
] as const
const aliases:Record<string,string[]>={id_national:["idNational"],id_international:["idInternational","idFiba"],nom_complet:["nomComplet"],id_sexe:["sexe"],date_de_naissance:["dateNaissance"],lieu_de_naissance:["lieuNaissance"],observations:["observation"],id_grade_arbitre:["grade"],id_specialite_sante:["id_specialite","specialite"]}
function actorValue(actor:ActorRecord|undefined,key:string){
  if(!actor)return ""
  const value=actor[key]??aliases[key]?.map(alias=>actor[alias]).find(Boolean)??""
  if(key!=="id_sexe")return value
  const normalized=value.normalize("NFD").replace(/\p{Diacritic}/gu,"").trim().toUpperCase()
  if(["M","MASCULIN","MASCULINE","SEX001"].includes(normalized))return "SEX001"
  if(["F","FEMININ","FEMININE","SEX002"].includes(normalized))return "SEX002"
  if(["AUTRE","SEX099"].includes(normalized))return "SEX099"
  return value
}
const initial=(actor?:ActorRecord)=>Object.fromEntries(fields.map(([key,,type])=>{const value=actorValue(actor,key);return[key,type==="date"?formatDateForDisplay(value):value]}).concat([["id_specialite_sante",actorValue(actor,"id_specialite_sante")],["id_type_autre_acteur",actorValue(actor,"id_type_autre_acteur")],["id_grade_arbitre",actorValue(actor,"id_grade_arbitre")]]))

export function ActorEditor({kind,actor,onSaved,buttonLabel,formExtra,iconOnly=false,canEdit}:{kind:ActorKind;actor?:ActorRecord;onSaved?:(actor:ActorRecord)=>void;buttonLabel?:string;formExtra?:ReactNode;iconOnly?:boolean;canEdit?:boolean}){
  const {toast}=useToast(), submitting=useRef(false), referenceRequest=useRef<AbortController | null>(null), triggerRef=useRef<HTMLButtonElement | null>(null)
  const [refsLoading,setRefsLoading]=useState(false),[refsError,setRefsError]=useState("")
  const loadedReferences = useRef<ActorKind | null>(null)
  const [federal,setFederal]=useState(false),[open,setOpen]=useState(false),[saving,setSaving]=useState(false),[values,setValues]=useState<Record<string,string>>(()=>initial(actor)),[initialValues,setInitialValues]=useState<Record<string,string>>(()=>initial(actor)),[confirmClose,setConfirmClose]=useState(false),[errors,setErrors]=useState<Record<string,string>>({}),[refs,setRefs]=useState<Record<string,{id:string;label:string}[]>>({})
  useEffect(()=>{if(canEdit!==undefined){setFederal(canEdit);return}void fetch("/api/auth/me").then(r=>r.json()).then(j=>setFederal(j?.user?.role==="federal"&&j?.user?.typeUser==="ADMIN")).catch(()=>setFederal(false))},[canEdit])
  useEffect(()=>{if(open&&Object.keys(errors).length)document.getElementById(`actor-${kind}-${Object.keys(errors).find(key=>key!=="_form")}`)?.focus()},[errors,open,kind])
  const set=(key:string,value:string)=>setValues(v=>({...v,[key]:value}))
  const loadReferences=useCallback(async()=>{
    if(referenceRequest.current || loadedReferences.current===kind)return
    const controller=new AbortController();referenceRequest.current=controller
    loadedReferences.current=null
    setRefsLoading(true);setRefsError("");setRefs({})
    try{
      const r=await fetch(`/api/acteurs/referentiels?kind=${encodeURIComponent(kind)}`,{cache:"no-store",signal:controller.signal}),j=await r.json()
      if(!r.ok)throw new Error("Référentiels temporairement indisponibles.")
      const required=["SEXES",...(kind==="medecins"?["SPECIALITES_MEDECINS"]:kind==="autres"?["TYPES_AUTRES_ACTEURS"]:[])]
      if(required.some(key=>!Array.isArray(j.referentiels?.[key])||!j.referentiels[key].length))throw new Error("Une liste obligatoire est indisponible. Contactez l’administration.")
      if(!controller.signal.aborted){loadedReferences.current=kind;setRefs(j.referentiels)}
    }catch{if(!controller.signal.aborted)setRefsError("Les listes de référence sont indisponibles. Réessayez avant d’enregistrer.")}
    finally{if(referenceRequest.current===controller){referenceRequest.current=null;if(!controller.signal.aborted)setRefsLoading(false)}}
  },[kind])
  useEffect(()=>{if(!federal){setRefs({});setRefsLoading(false);setRefsError("")}return()=>{referenceRequest.current?.abort();referenceRequest.current=null;loadedReferences.current=null}},[federal,kind])
  if(!federal)return null
  const dirty=Object.keys(values).some(key=>values[key]!==initialValues[key])
  const close=()=>{if(saving)return;if(dirty){setConfirmClose(true);return}setOpen(false)}
  const start=()=>{const next=initial(actor);setValues(next);setInitialValues(next);setErrors({});setOpen(true);void loadReferences()}
  const submit=async(e:React.FormEvent)=>{e.preventDefault();if(submitting.current||refsLoading||refsError)return;submitting.current=true;setSaving(true);setErrors({});try{const endpoint=`/api/${kind}${actor?`/${encodeURIComponent(actor.id)}`:""}`,r=await fetch(endpoint,{method:actor?"PUT":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(values)}),j=await r.json();if(!r.ok){setErrors({...j?.error?.fields,_form:j?.error?.message||"Enregistrement impossible."});return}if(!j.actor?.id)throw new Error("Réponse incomplète");clearActorListCache(kind==="athletes"?"/api/athletes?view=table":`/api/${kind}`);onSaved?.(j.actor);setOpen(false);toast({title:actor?"Modification enregistrée":"Création enregistrée",description:`La fiche ${labels[kind]} a été enregistrée.`})}catch{setErrors({_form:"Service temporairement indisponible."})}finally{submitting.current=false;setSaving(false)}}
  const renderField=([key,baseLabel,type]:typeof fields[number])=>{
    const label=kind==="athletes" ? key==="id_national"?"ID national":key==="id_international"?"ID FIBA":key==="email"?"Adresse e-mail":baseLabel : baseLabel
    const otherFields=["nom_complet","id_sexe","date_de_naissance","nationalite","telephone","email","entite","role","statut","observations"]
    if((kind==="autres"&&!otherFields.includes(key))||(kind!=="autres"&&(key==="entite"||key==="role")))return null
    const id=`actor-${kind}-${key}`,error=errors[key],errorId=`${id}-error`
    if(type==="sex"||type==="status"){
      const options=type==="sex"?(refs.SEXES||[]):[{id:"ACTIF",label:"Actif"},{id:"INACTIF",label:"Inactif"}]
      return <div key={key} className="space-y-2"><Label htmlFor={id}>{label} *</Label><Select value={values[key]} onValueChange={v=>set(key,v)} disabled={saving||refsLoading||!!refsError}><SelectTrigger id={id} aria-invalid={!!error} aria-describedby={error?errorId:undefined}><SelectValue placeholder="Sélectionner"/></SelectTrigger><SelectContent>{options.map(o=><SelectItem key={o.id} value={o.id}>{o.label}</SelectItem>)}</SelectContent></Select>{error?<p id={errorId} className="text-sm text-destructive">{error}</p>:null}</div>
    }
    return <div key={key} className={type==="textarea"?"space-y-2 md:col-span-2":"space-y-2"}><Label htmlFor={id}>{label}{key==="nom_complet"?" *":""}</Label>{type==="textarea"?<Textarea id={id} value={values[key]} onChange={e=>set(key,e.target.value)} disabled={saving} aria-invalid={!!error} aria-describedby={error?errorId:undefined}/>:<Input id={id} type={type==="date"?"text":type} inputMode={type==="date"?"numeric":undefined} maxLength={type==="date"?10:undefined} placeholder={type==="date"?"JJ/MM/AAAA":undefined} required={key==="nom_complet"} value={values[key]} onChange={e=>set(key,type==="date"?formatCompactDateInput(e.target.value):e.target.value)} disabled={saving} aria-invalid={!!error} aria-describedby={error?errorId:undefined}/>} {error?<p id={errorId} className="text-sm text-destructive">{error}</p>:null}</div>
  }
  const extra=kind==="medecins"?["id_specialite_sante","Spécialité","SPECIALITES_MEDECINS"]:kind==="autres"?["id_type_autre_acteur","Type d’autre acteur","TYPES_AUTRES_ACTEURS"]:kind==="arbitres"?["id_grade_arbitre","Grade","GRADES_ARBITRES"]:null
  return (
    <>
      <Button ref={triggerRef} type="button" variant={iconOnly ? "ghost" : actor ? "outline" : "default"} size={iconOnly ? "icon-sm" : "default"} aria-label={iconOnly ? `Modifier ${actor?.nom_complet || labels[kind]}` : undefined} title={iconOnly ? "Modifier" : undefined} onClick={start}>
        {actor ? <Pencil /> : <Plus />}
        {iconOnly ? null : buttonLabel ?? (actor ? "Modifier" : `Ajouter un ${labels[kind]}`)}
      </Button>
      <Sheet open={open} onOpenChange={value => { if (!value) close() }}>
        <SheetContent
          onCloseAutoFocus={event => { event.preventDefault(); triggerRef.current?.focus() }}
          onEscapeKeyDown={event => { if (saving || confirmClose) event.preventDefault() }}
          onPointerDownOutside={event => { if (saving || confirmClose) event.preventDefault() }}
          className="w-full overflow-y-auto sm:max-w-2xl"
        >
          <SheetHeader>
            <SheetTitle>{kind === "athletes" ? (actor ? "Modifier l’athlète" : "Créer un athlète") : <>{actor ? "Modifier" : "Ajouter"} {labels[kind]}</>}</SheetTitle>
            <SheetDescription>Identité et informations stables uniquement. L’identifiant principal est généré par le serveur.</SheetDescription>
          </SheetHeader>
          <form onSubmit={submit} aria-busy={saving || refsLoading} className="space-y-6 px-4 pb-6">
            {refsLoading ? <p role="status" className="text-sm text-muted-foreground">Chargement des listes de référence…</p> : null}
            {refsError ? <div role="alert" className="rounded-lg border border-destructive/30 p-3 text-sm"><p>{refsError}</p><Button type="button" variant="outline" onClick={() => void loadReferences()}>Réessayer</Button></div> : null}
            {formExtra}
            <div className="rounded-lg bg-muted/50 p-3 text-sm"><span className="font-medium">Identifiant principal : </span>{actor?.id || "Attribué à la création"}</div>
            {["Identification", "Coordonnées", "Passeport", "Complément"]
              .filter(section => (kind !== "autres" || section !== "Passeport") && !(kind === "athletes" && !actor && section === "Passeport"))
              .map(section => (
                <fieldset key={section} className="grid gap-4 rounded-lg border p-4 md:grid-cols-2">
                  {kind === "athletes" && !actor && section === "Complément" ? null : <legend className="px-2 text-sm font-semibold">{section}</legend>}
                  {fields.filter(field => field[3] === section).map(renderField)}
                  {section === "Complément" && extra ? (
                    <div className="space-y-2">
                      <Label htmlFor={`actor-${kind}-extra`}>{extra[1]}</Label>
                      <Select value={values[extra[0]]} onValueChange={value => set(extra[0], value)} disabled={saving || refsLoading || !!refsError}>
                        <SelectTrigger id={`actor-${kind}-extra`} aria-describedby={errors[extra[0]] ? `actor-${kind}-extra-error` : undefined} aria-invalid={!!errors[extra[0]]}><SelectValue placeholder="Sélectionner" /></SelectTrigger>
                        <SelectContent>{(refs[extra[2]] || []).map(option => <SelectItem key={option.id} value={option.id}>{option.label}</SelectItem>)}</SelectContent>
                      </Select>
                      {errors[extra[0]] ? <p id={`actor-${kind}-extra-error`} className="text-sm text-destructive">{errors[extra[0]]}</p> : null}
                    </div>
                  ) : null}
                </fieldset>
              ))}
            {errors._form ? <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{errors._form}</p> : null}
            <SheetFooter>
              <Button type="button" variant="outline" onClick={close} disabled={saving}>Annuler</Button>
              <Button type="submit" disabled={saving || refsLoading || !!refsError}>{saving ? <><Loader2 className="animate-spin" />Enregistrement…</> : "Enregistrer"}</Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
      <AlertDialog open={confirmClose} onOpenChange={setConfirmClose}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Abandonner les modifications ?</AlertDialogTitle>
            <AlertDialogDescription>Les modifications non enregistrées seront perdues.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Continuer la modification</AlertDialogCancel>
            <AlertDialogAction onClick={() => { setConfirmClose(false); setOpen(false) }}>Abandonner</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
