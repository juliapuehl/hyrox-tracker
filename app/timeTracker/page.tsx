"use client"

import { useEffect, useState } from "react"
import { collection, onSnapshot, orderBy, query, where } from "firebase/firestore"
import { Clock } from "lucide-react"

// components
import ParticipantsSidebar from "@/components/ParticipantsSidebar"
import ParticipantTracker from "@/components/ParticipantTracker"
import { db } from "@/lib/firebase"
import { useAuth } from "@/lib/auth-context"
import { useActiveCompetitionId } from "@/lib/activeCompetition"
import { mapCompetitionEntryDoc } from "@/lib/participantMapping"
import type { Participant } from "@/lib/types"

export default function TimeTrackerPage() {
  const { isAdmin } = useAuth()
  const { activeCompetitionId, isLoading: isLoadingActiveCompetition } = useActiveCompetitionId()
  const [rawParticipants, setRawParticipants] = useState<Participant[]>([])
  const [isLoadingParticipants, setIsLoadingParticipants] = useState(true)
  const [selectedParticipantId, setSelectedParticipantId] = useState<string | null>(null)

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
  const selectedParticipant = participants.find((participant) => participant.id === selectedParticipantId) ?? null

  return (
    <>
      <ParticipantsSidebar
        participants={participants.filter((p) => p.status !== "finished")}
        statsParticipants={participants}
        isLoading={isLoading}
        canAddParticipant={isAdmin}
        activeCompetitionId={activeCompetitionId}
        selectedParticipantId={selectedParticipantId}
        onSelectParticipant={(participant) => setSelectedParticipantId(participant.id)}
      />

      {selectedParticipant ? (
        <ParticipantTracker participant={selectedParticipant} />
      ) : (
        <main className="flex-1 flex items-center justify-center px-12 py-8 bg-[#F6F6F6]">
          <div className="flex flex-col items-center gap-4">
            <div className="flex items-center justify-center size-16 rounded-full bg-[rgba(93,154,141,0.25)] border border-[#EAEAEA] shadow-sm">
              <Clock size={24} className="text-[#558C80]" />
            </div>
            <div className="flex flex-col items-center gap-0">
              <p className="font-manrope font-semibold text-2xl text-center text-[#57595A]">
                Select a Participant
              </p>
              <p className="text-sm text-center text-[#57595A]">
                Choose an athlete from the list to start tracking
              </p>
            </div>
          </div>
        </main>
      )}
    </>
  )
}
