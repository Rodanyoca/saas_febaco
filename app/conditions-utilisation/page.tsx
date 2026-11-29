import { LegalPage } from "@/components/legal/legal-page"
import { termsDocument } from "@/lib/legal-content"

export const metadata = { title: "Conditions d’utilisation — FEBACO", robots: { index:false, follow:false } }

export default function TermsPage() {
  return <LegalPage document={termsDocument}/>
}
