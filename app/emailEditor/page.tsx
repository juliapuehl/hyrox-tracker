"use client"

import { useEffect, useState } from "react"
import { collection, onSnapshot, orderBy, query } from "firebase/firestore"

import EmailEditor from "@/components/EmailEditor"
import ParticipantsSidebar from "@/components/ParticipantsSidebar"
import { db } from "@/lib/firebase"
import { useAuth } from "@/lib/auth-context"
import type { HyroxExercises, Participant } from "@/lib/types"

function formatStartTime(date: Date): string {
  return date.toLocaleTimeString("de-CH", { hour: "2-digit", minute: "2-digit" })
}

export default function EmailEditorPage() {
  const { user } = useAuth()
  const [participants, setParticipants] = useState<Participant[]>([])
  const [isLoadingParticipants, setIsLoadingParticipants] = useState(true)

  useEffect(() => {
    const participantsQuery = query(collection(db, "participants"), orderBy("startTime"))
    return onSnapshot(participantsQuery, (snapshot) => {
      setParticipants(
        snapshot.docs.map((doc) => {
          const data = doc.data()
          return {
            id: doc.id,
            name: data.name,
            email: data.email,
            startTime: data.startTime.toDate(),
            status: data.status,
            actualStartTime: data.actualStartTime?.toDate(),
            splits: data.splits
              ? (Object.fromEntries(
                  Object.entries(data.splits as Record<string, { toDate: () => Date }>).map(
                    ([exercise, value]) => [exercise, value.toDate()]
                  )
                ) as Partial<Record<HyroxExercises, Date>>)
              : undefined,
          }
        })
      )
      setIsLoadingParticipants(false)
    })
  }, [])

  return (
    <>
      <ParticipantsSidebar
        participants={participants}
        isLoading={isLoadingParticipants}
        canAddParticipant={!!user}
        showStats={false}
        getSecondaryLabel={(p) => formatStartTime(p.startTime)}
        enableRowActions
      />
      <EmailEditor participants={participants} />
    </>
  )
}
