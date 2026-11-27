import { Suspense } from "react"
import localFont from "next/font/local"
import LoginClient from "./login-client"

const geist = localFont({ src: "./fonts/geist-latin.woff2", variable: "--font-geist-sans", display: "swap", weight: "100 900" })

export default function LoginPage() {
  return (
    <div className={geist.variable}>
      <Suspense>
        <LoginClient />
      </Suspense>
    </div>
  )
}
