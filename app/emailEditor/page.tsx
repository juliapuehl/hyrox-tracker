"use client"

import { useEffect, useState } from "react"
import { collection, onSnapshot, orderBy, query } from "firebase/firestore"
import { Mail } from "lucide-react"

import ParticipantsSidebar from "@/components/ParticipantsSidebar"
import EmailEditor from "@/components/EmailEditor"
import { db } from "@/lib/firebase"
import { useAuth } from "@/lib/auth-context"
import type { HyroxExercises, Participant } from "@/lib/types"

export default function EmailEditorPage() {
  const { user } = useAuth()
  const [participants, setParticipants] = useState<Participant[]>([])
  const [isLoadingParticipants, setIsLoadingParticipants] = useState(true)
  const [selectedParticipantId, setSelectedParticipantId] = useState<string | null>(null)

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
                  Object.entries(data.splits as Record<string, { toDate: () => Date }>).map(([exercise, value]) => [
                    exercise,
                    value.toDate(),
                  ])
                ) as Partial<Record<HyroxExercises, Date>>)
              : undefined,
          }
        })
      )
      setIsLoadingParticipants(false)
    })
  }, [])

  const selectedParticipant = participants.find((p) => p.id === selectedParticipantId) ?? null

  return (
    <>
      <ParticipantsSidebar
        participants={participants}
        isLoading={isLoadingParticipants}
        canAddParticipant={!!user}
        selectedParticipantId={selectedParticipantId}
        onSelectParticipant={(participant) => setSelectedParticipantId(participant.id)}
      />

      {selectedParticipant ? (
        <EmailEditor participant={selectedParticipant} />
      ) : (
        <main className="flex-1 flex items-center justify-center px-12 py-8 bg-[#F6F6F6]">
          <div className="flex flex-col items-center gap-4">
            <div className="flex items-center justify-center size-16 rounded-full bg-[rgba(93,154,141,0.25)] border border-[#EAEAEA] shadow-sm">
              <Mail size={24} className="text-[#558C80]" />
            </div>
            <div className="flex flex-col items-center gap-0">
              <p className="font-manrope font-semibold text-2xl text-center text-[#57595A]">
                Select a Participant
              </p>
              <p className="text-sm text-center text-[#57595A]">
                Choose an athlete to compose their results email
              </p>
            </div>
          </div>
        </main>
      )}
    </>
  )
}
