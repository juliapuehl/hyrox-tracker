"use client"

import { useEffect, useState } from "react"
import { collection, onSnapshot, orderBy, query } from "firebase/firestore"
import { Award, Users, Zap } from "lucide-react"

// components
import Leaderboard from "@/components/Leaderboard"
import StatCard from "@/components/StatCard"
import { db } from "@/lib/firebase"
import { formatDuration } from "@/lib/formatDuration"
import { getTotalDurationMs } from "@/lib/results"
import type { HyroxExercises, Participant } from "@/lib/types"

export default function ResultsOverviewPage() {
  const [participants, setParticipants] = useState<Participant[]>([])
  const [isLoadingParticipants, setIsLoadingParticipants] = useState(true)
  const [isLeaderboardScrolled, setIsLeaderboardScrolled] = useState(false)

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

  const inProgressCount = participants.filter((participant) => participant.status === "in progress").length
  const finishedCount = participants.filter((participant) => participant.status === "finished").length
  const bestTimeMs = participants.reduce<number | null>((best, participant) => {
    const total = getTotalDurationMs(participant)
    if (total === null) return best
    return best === null || total < best ? total : best
  }, null)

  function handleWheel(e: React.WheelEvent) {
    if (e.deltaY > 0) setIsLeaderboardScrolled(true)
    else if (e.deltaY < 0) setIsLeaderboardScrolled(false)
  }

  return (
    <main onWheel={handleWheel} className="flex-1 min-h-0 flex flex-col gap-4 px-12 py-16 bg-[#F6F6F6]">
      <div className="flex flex-col gap-2 pb-8 shrink-0">
        <p className="font-manrope font-bold text-[40px] text-[#57595A] leading-none">Results Overview</p>
        <p className="text-lg text-[#57595A]">Performance metrics and athlete comparisons</p>
      </div>

      <div
        className={`shrink-0 overflow-hidden transition-all duration-300 ${
          isLeaderboardScrolled ? "max-h-0 opacity-0" : "max-h-[200px] opacity-100 pb-8"
        }`}
      >
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <StatCard
            label="Total Athletes"
            value={participants.length}
            icon={<Users size={20} className="text-[#57595A]" />}
            iconBg="bg-[#D2D3D3]"
          />
          <StatCard
            label="In Progress"
            value={inProgressCount}
            icon={<Zap size={20} className="text-[#2D2D2D]" />}
            iconBg="bg-[#FFFACE]"
          />
          <StatCard
            label="Finished"
            value={finishedCount}
            icon={<Zap size={20} className="text-[#558C80]" />}
            iconBg="bg-[rgba(93,154,141,0.25)]"
          />
          <StatCard
            label="Best Time"
            value={bestTimeMs !== null ? formatDuration(bestTimeMs) : "--:--:--"}
            icon={<Award size={20} className="text-[#2D2D2D]" />}
            iconBg="bg-[#FFFACE]"
          />
        </div>
      </div>

      <Leaderboard participants={participants} isLoading={isLoadingParticipants} />
    </main>
  )
}
