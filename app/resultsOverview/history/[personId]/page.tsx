"use client"

import { use, useEffect, useState } from "react"
import Link from "next/link"
import { collection, doc, getDoc, onSnapshot, orderBy, query, where } from "firebase/firestore"
import { Award, ArrowLeft, ChevronDown, ChevronUp } from "lucide-react"

import { db } from "@/lib/firebase"
import { formatDuration } from "@/lib/formatDuration"
import { HYROX_EXERCISE_DISTANCE, HYROX_EXERCISE_LABEL } from "@/lib/hyroxExercises"
import { mapCompetitionEntryDoc } from "@/lib/participantMapping"
import { getCompletedSplits, getTotalDurationMs } from "@/lib/results"
import type { ParticipantIdentity, Participant as CompetitionEntry } from "@/lib/types"

type HistoryPageProps = {
  params: Promise<{ personId: string }>
}

export default function ParticipantHistoryPage({ params }: HistoryPageProps) {
  const { personId } = use(params)

  const [identity, setIdentity] = useState<ParticipantIdentity | null>(null)
  const [isLoadingIdentity, setIsLoadingIdentity] = useState(true)
  const [entries, setEntries] = useState<CompetitionEntry[]>([])
  const [isLoadingEntries, setIsLoadingEntries] = useState(true)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    getDoc(doc(db, "participants", personId)).then((snapshot) => {
      if (cancelled) return
      if (snapshot.exists()) {
        const data = snapshot.data()
        setIdentity({
          id: snapshot.id,
          name: data.name,
          email: data.email,
          createdAt: data.createdAt?.toDate() ?? new Date(),
        })
      }
      setIsLoadingIdentity(false)
    })
    return () => {
      cancelled = true
    }
  }, [personId])

  useEffect(() => {
    const entriesQuery = query(
      collection(db, "competitionEntries"),
      where("personId", "==", personId),
      orderBy("competitionDate", "desc")
    )
    return onSnapshot(entriesQuery, (snapshot) => {
      setEntries(snapshot.docs.map(mapCompetitionEntryDoc))
      setIsLoadingEntries(false)
    })
  }, [personId])

  const isLoading = isLoadingIdentity || isLoadingEntries

  return (
    <main className="flex-1 min-h-0 overflow-y-auto px-12 py-16 bg-[#F6F6F6]">
      <Link
        href="/resultsOverview"
        className="inline-flex items-center gap-1.5 pb-6 text-sm font-semibold text-[#57595A] hover:underline"
      >
        <ArrowLeft size={16} />
        Back to Results Overview
      </Link>

      {isLoading ? (
        <div className="flex flex-col gap-4" aria-label="Loading history">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[88px] w-full animate-pulse rounded-2xl bg-white" />
          ))}
        </div>
      ) : !identity ? (
        <p className="text-sm text-[#57595A]">This participant could not be found.</p>
      ) : (
        <>
          <div className="flex flex-col gap-2 pb-8">
            <p className="font-manrope font-bold text-[40px] text-[#57595A] leading-none uppercase">
              {identity.name}
            </p>
            <p className="text-lg text-[#57595A]">{entries.length} competition{entries.length === 1 ? "" : "s"}</p>
          </div>

          {entries.length === 0 ? (
            <p className="text-sm text-[#57595A]">No competitions recorded yet.</p>
          ) : (
            <div className="flex flex-col gap-4">
              {entries.map((entry) => {
                const isExpanded = expandedId === entry.id
                const splits = getCompletedSplits(entry)
                const totalMs = getTotalDurationMs(entry)

                return (
                  <div
                    key={entry.id}
                    className="bg-white rounded-2xl shadow-[2px_2px_4px_0px_rgba(0,0,0,0.25)] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                      className="flex items-center justify-between gap-4 w-full px-8 py-6 text-left"
                    >
                      <div className="flex items-center gap-4">
                        <div className="flex items-center justify-center size-10 rounded-full bg-[#F6F6F6]">
                          <Award size={18} className="text-[#57595A]" />
                        </div>
                        <div className="flex flex-col">
                          <p className="font-manrope font-semibold text-base text-black">
                            {entry.competitionName}
                          </p>
                          <p className="text-sm text-[#8E9090] uppercase">{entry.status}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <p className="font-manrope font-semibold text-base text-[#2D2D2D]">
                          {totalMs !== null ? formatDuration(totalMs) : "--:--:--"}
                        </p>
                        {isExpanded ? (
                          <ChevronUp size={20} className="text-[#2D2D2D]" />
                        ) : (
                          <ChevronDown size={20} className="text-[#2D2D2D]" />
                        )}
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="flex flex-col gap-2.5 px-8 pb-6">
                        {splits.length === 0 ? (
                          <p className="text-sm text-[#8E9090] text-center py-2">No splits recorded</p>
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
              })}
            </div>
          )}
        </>
      )}
    </main>
  )
}
