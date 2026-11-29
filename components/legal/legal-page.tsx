import Image from "next/image"
import Link from "next/link"
import { legalContact, legalDisplayDate, legalDraftDate, type LegalDocument } from "@/lib/legal-content"

const focus = "rounded focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-4"

export function LegalPage({document}:{document:LegalDocument}) {
  return <main id="haut" className="min-h-dvh bg-background px-4 py-6 text-foreground sm:px-6 sm:py-10">
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="rounded-xl border border-border bg-card p-5 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="flex min-w-0 items-center gap-4">
            <Image src="/images/logo-febaco.png" alt="Logo FEBACO" width={64} height={64} unoptimized className="shrink-0 object-contain"/>
            <div><p className="text-xs font-medium uppercase tracking-widest text-primary">Espace institutionnel · FEBACO</p><p className="mt-1 text-sm text-muted-foreground">Fédération de Basketball du Congo</p></div>
          </div>
          <Link href="/login" prefetch={false} className={`${focus} inline-flex min-h-10 items-center border border-border px-4 text-sm font-medium hover:bg-muted`}>Retour à la connexion</Link>
        </div>
        <h1 className="mt-8 break-words text-3xl font-bold tracking-tight sm:text-4xl">{document.title}</h1>
        <p className="mt-3 text-sm text-muted-foreground">Rédaction du <time dateTime={legalDraftDate}>{legalDisplayDate}</time></p>
        <p className="mt-4 max-w-3xl text-base leading-7 text-muted-foreground">{document.introduction}</p>
        <p role="note" className="mt-5 rounded-lg border border-primary/30 bg-primary/5 px-4 py-3 text-sm">Version de rédaction — à valider par la FEBACO avant publication définitive.</p>
      </header>
      <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <nav aria-label="Sommaire" className="rounded-xl border border-border bg-card p-5 lg:sticky lg:top-6">
          <h2 className="font-semibold">Sommaire</h2>
          <ol className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-1">
            {document.sections.map(section=><li key={section.id}><a href={`#${section.id}`} className={`${focus} block leading-6 text-muted-foreground hover:text-primary`}>{section.title}</a></li>)}
            <li><a href="#contact" className={`${focus} text-muted-foreground hover:text-primary`}>Contact FEBACO</a></li>
          </ol>
        </nav>
        <article aria-label={document.title} className="min-w-0 rounded-xl border border-border bg-card p-5 sm:p-8">
          <div className="space-y-9">
            {document.sections.map(section=><section id={section.id} key={section.id} aria-labelledby={`${section.id}-titre`} className="scroll-mt-6 space-y-4">
              <h2 id={`${section.id}-titre`} className="break-words text-xl font-semibold tracking-tight">{section.title}</h2>
              {section.paragraphs.map(paragraph=><p key={paragraph} className="text-sm leading-7 text-muted-foreground sm:text-base">{paragraph}</p>)}
              {section.items&&<ul className="list-disc space-y-3 pl-5 text-sm leading-7 text-muted-foreground sm:text-base">{section.items.map(item=><li key={item}>{item}</li>)}</ul>}
            </section>)}
            <section id="contact" aria-labelledby="contact-titre" className="scroll-mt-6 rounded-lg border border-border bg-background/40 p-5">
              <h2 id="contact-titre" className="text-xl font-semibold">Contact FEBACO</h2>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">Fédération de Basketball du Congo — demandes relatives au système de gestion et aux données personnelles.</p>
              <a href={`mailto:${legalContact}`} className={`${focus} mt-2 inline-block break-all font-medium text-primary underline underline-offset-4`}>{legalContact}</a>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">Indiquez l’objet de votre demande et le dossier concerné, sans communiquer votre mot de passe.</p>
            </section>
          </div>
        </article>
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-5 border-t border-border py-5 text-sm text-muted-foreground">
        <nav aria-label="Informations juridiques" className="flex flex-wrap gap-x-6 gap-y-3">
          <Link href="/confidentialite" prefetch={false} className={`${focus} hover:text-primary`}>Politique de confidentialité</Link>
          <Link href="/conditions-utilisation" prefetch={false} className={`${focus} hover:text-primary`}>Conditions d’utilisation</Link>
          <a href="#haut" className={`${focus} hover:text-primary`}>Haut de page</a>
        </nav>
        <p>Design by <span className="font-semibold text-foreground">DS Concept</span></p>
      </footer>
    </div>
  </main>
}
