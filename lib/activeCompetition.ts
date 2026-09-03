"use client"

import { useEffect, useState } from "react"
import { doc, onSnapshot } from "firebase/firestore"
import { db } from "@/lib/firebase"

/**
 * Subscribes to the `appState/activeCompetition` singleton pointer — publicly readable, so this
 * is safe to use from unauthenticated pages (unlike reading `competitions/{id}` directly, which
 * is admin-only; fetch the competition's own name/date only from an admin-gated context).
 */
export function useActiveCompetitionId(): { activeCompetitionId: string | null; isLoading: boolean } {
  const [activeCompetitionId, setActiveCompetitionId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    return onSnapshot(doc(db, "appState", "activeCompetition"), (snapshot) => {
      setActiveCompetitionId(snapshot.exists() ? (snapshot.data().competitionId ?? null) : null)
      setIsLoading(false)
    })
  }, [])

  return { activeCompetitionId, isLoading }
}
