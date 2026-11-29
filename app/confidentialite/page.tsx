import { LegalPage } from "@/components/legal/legal-page"
import { privacyDocument } from "@/lib/legal-content"

export const metadata = { title: "Politique de confidentialité — FEBACO", robots: { index:false, follow:false } }

export default function PrivacyPage() {
  return <LegalPage document={privacyDocument}/>
}
