"use client"

import { useEffect, useState } from "react"

export function useActorEditAccess() {
  const [canEdit, setCanEdit] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    void fetch("/api/auth/me", { signal: controller.signal })
      .then(response => response.json())
      .then(payload => {
        if (!controller.signal.aborted) {
          setCanEdit(payload.user?.role === "federal" && payload.user?.typeUser === "ADMIN")
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setCanEdit(false)
      })
    return () => controller.abort()
  }, [])

  return canEdit
}
