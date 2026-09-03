"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Award, ChevronDown, ChevronUp } from "lucide-react"
import { formatDuration } from "@/lib/formatDuration"
import { HYROX_EXERCISE_DISTANCE, HYROX_EXERCISE_LABEL } from "@/lib/hyroxExercises"
import { getCompletedSplits, getTotalDurationMs } from "@/lib/results"
import type { Participant, ParticipantStatus } from "@/lib/types"

type LeaderboardProps = {
  participants: Participant[]
  isLoading?: boolean
}

const STATUS_RANK: Record<ParticipantStatus, number> = {
  finished: 0,
  "in progress": 1,
  "not started": 2,
}

function rankParticipants(participants: Participant[]) {
  return [...participants].sort((a, b) => {
    if (STATUS_RANK[a.status] !== STATUS_RANK[b.status]) {
      return STATUS_RANK[a.status] - STATUS_RANK[b.status]
    }
    if (a.status === "finished") {
      return (getTotalDurationMs(a) ?? 0) - (getTotalDurationMs(b) ?? 0)
    }
    return a.startTime.getTime() - b.startTime.getTime()
  })
}

export default function Leaderboard({ participants, isLoading = false }: LeaderboardProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [now, setNow] = useState(() => new Date())

  const hasInProgress = participants.some((participant) => participant.status === "in progress")

  useEffect(() => {
    if (!hasInProgress) return
    const interval = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(interval)
  }, [hasInProgress])

  function timeLabel(participant: Participant) {
    if (participant.status === "finished") {
      return formatDuration(getTotalDurationMs(participant) ?? 0)
    }
    if (participant.status === "in progress" && participant.actualStartTime) {
      return formatDuration(now.getTime() - participant.actualStartTime.getTime())
    }
    return "--:--:--"
  }

  const ranked = rankParticipants(participants)

  return (
    <div className="bg-white rounded-2xl shadow-[2px_2px_4px_0px_rgba(0,0,0,0.25)] flex-1 min-h-0 flex flex-col overflow-hidden">
      <div className="flex items-center gap-4 px-16 py-10 shrink-0">
        <Award size={24} className="text-[#57595A]" />
        <p className="font-manrope font-bold text-lg uppercase text-[#57595A]">Leaderboard</p>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto px-16 pb-10 flex flex-col gap-4">
        {isLoading ? (
          <div className="flex flex-col gap-4" aria-label="Loading leaderboard">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-[57px] w-full animate-pulse rounded-2xl bg-[#F6F6F6]" />
            ))}
          </div>
        ) : ranked.length === 0 ? (
          <p className="text-center text-sm text-[#57595A]">No participants added yet</p>
        ) : (
          ranked.map((participant, index) => {
            const rank = index + 1
            const isLeader = rank === 1 && participant.status === "finished"
            const isExpanded = expandedId === participant.id
            const splits = getCompletedSplits(participant)

            return (
              <div key={participant.id} className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : participant.id)}
                  className={`flex items-center justify-between gap-4 w-full rounded-2xl px-6 py-3 text-left ${
                    isExpanded
                      ? "bg-[#FFFACE] border border-[#FEEB35]"
                      : rank === 1
                        ? "bg-[#FFFACE]"
                        : "bg-[#E9E9E9]"
                  }`}
                >
                  <div className="flex items-center gap-6 shrink-0">
                    <span
                      className={`flex items-center justify-center size-8 rounded-full font-manrope font-bold text-base text-black ${
                        rank === 1 ? "bg-[#FEEB35]" : "bg-[#D2D3D3]"
                      }`}
                    >
                      {rank}
                    </span>
                    <Link
                      href={`/resultsOverview/history/${participant.personId}`}
                      onClick={(e) => e.stopPropagation()}
                      className="font-manrope font-semibold text-base text-black uppercase hover:underline"
                    >
                      {participant.name}
                    </Link>
                  </div>

                  <div className="flex flex-1 items-center justify-end gap-4 px-2 min-w-0">
                    <p className="font-manrope font-semibold text-base text-[#2D2D2D] text-center w-20">
                      {timeLabel(participant)}
                    </p>
                    {isLeader && <span className="text-2xl">🏆</span>}
                  </div>

                  {isExpanded ? (
                    <ChevronUp size={24} className="shrink-0 text-[#2D2D2D]" />
                  ) : (
                    <ChevronDown size={24} className="shrink-0 text-[#2D2D2D]" />
                  )}
                </button>

                {isExpanded && (
                  <div className="flex flex-col gap-2.5 rounded-2xl border border-[#FEEB35] px-4 py-3">
                    {splits.length === 0 ? (
                      <p className="text-sm text-[#8E9090] text-center py-2">No splits recorded yet</p>
                    ) : (
                      splits.map((split, splitIndex) => (
                        <div
                          key={split.exercise}
                          className="flex items-center justify-between px-6 py-2 rounded-lg border border-[#EAEAEA] bg-[#F0F8F6]"
                        >
                          <div className="flex items-center gap-2">
                            <span className="flex items-center justify-center size-5 rounded-full bg-[rgba(85,140,128,0.7)] text-[#2D2D2D]">
                              <span className="font-bold text-[9.6px]">{splitIndex + 1}</span>
                            </span>
                            <span className="font-semibold text-[12.48px] text-[#2D2D2D]">
                              {HYROX_EXERCISE_LABEL[split.exercise]}
                            </span>
                            <span className="text-[11.2px] text-[#B1B2B2]">
                              {HYROX_EXERCISE_DISTANCE[split.exercise]}
                            </span>
                          </div>
                          <span className="text-[12.48px] text-[#2D2D2D]">{formatDuration(split.durationMs)}</span>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
