"use client"

import { useEffect, useState } from "react"
import { collection, onSnapshot, orderBy, query, where } from "firebase/firestore"

import EmailEditor from "@/components/EmailEditor"
import ParticipantsSidebar from "@/components/ParticipantsSidebar"
import { db } from "@/lib/firebase"
import { useAuth } from "@/lib/auth-context"
import { useActiveCompetitionId } from "@/lib/activeCompetition"
import { mapCompetitionEntryDoc } from "@/lib/participantMapping"
import type { Participant } from "@/lib/types"

function formatStartTime(date: Date): string {
  return date.toLocaleTimeString("de-CH", { hour: "2-digit", minute: "2-digit" })
}

export default function EmailEditorPage() {
  const { isAdmin } = useAuth()
  const { activeCompetitionId, isLoading: isLoadingActiveCompetition } = useActiveCompetitionId()
  const [rawParticipants, setRawParticipants] = useState<Participant[]>([])
  const [isLoadingParticipants, setIsLoadingParticipants] = useState(true)

  useEffect(() => {
    if (!activeCompetitionId) return
    const participantsQuery = query(
      collection(db, "competitionEntries"),
      where("competitionId", "==", activeCompetitionId),
      orderBy("startTime")
    )
    return onSnapshot(participantsQuery, (snapshot) => {
      setRawParticipants(snapshot.docs.map(mapCompetitionEntryDoc))
      setIsLoadingParticipants(false)
    })
  }, [activeCompetitionId])

  const participants = activeCompetitionId ? rawParticipants : []
  const isLoading = isLoadingActiveCompetition || (!!activeCompetitionId && isLoadingParticipants)

  return (
    <>
      <ParticipantsSidebar
        participants={participants}
        isLoading={isLoading}
        canAddParticipant={isAdmin}
        activeCompetitionId={activeCompetitionId}
        showStats={false}
        getSecondaryLabel={(p) => formatStartTime(p.startTime)}
        enableRowActions
      />
      <EmailEditor participants={participants} />
    </>
  )
}
