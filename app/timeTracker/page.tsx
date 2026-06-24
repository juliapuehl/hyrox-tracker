"use client"

import { useEffect, useState } from "react"
import { collection, onSnapshot, orderBy, query } from "firebase/firestore"
import { Clock } from "lucide-react"

// components
import ParticipantsSidebar from "@/components/ParticipantsSidebar"
import { db } from "@/lib/firebase"
import { useAuth } from "@/lib/auth-context"
import type { Participant } from "@/lib/types"

export default function TimeTrackerPage() {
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
      />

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
    </>
  )
}
