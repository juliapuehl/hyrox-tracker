"use client"

import { useEffect, useState } from "react"
import { collection, doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore"
import { Calendar, Plus } from "lucide-react"

import CompetitionModal from "@/components/CompetitionModal"
import { db } from "@/lib/firebase"
import { useAuth } from "@/lib/auth-context"
import { useActiveCompetitionId } from "@/lib/activeCompetition"
import type { Competition } from "@/lib/types"

function formatDate(date: Date): string {
  return date.toLocaleDateString("de-CH", { year: "numeric", month: "long", day: "numeric" })
}

export default function CompetitionsPage() {
  const { isAdmin } = useAuth()
  const { activeCompetitionId } = useActiveCompetitionId()
  const [competitions, setCompetitions] = useState<Competition[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isAdmin) return
    return onSnapshot(collection(db, "competitions"), (snapshot) => {
      const mapped = snapshot.docs.map((doc) => {
        const data = doc.data()
        return {
          id: doc.id,
          name: data.name,
          date: data.date.toDate(),
          createdAt: data.createdAt?.toDate() ?? new Date(),
        }
      })
      mapped.sort((a, b) => b.date.getTime() - a.date.getTime())
      setCompetitions(mapped)
      setIsLoading(false)
    })
  }, [isAdmin])

  async function handleSetActive(competitionId: string) {
    setError(null)
    try {
      await setDoc(doc(db, "appState", "activeCompetition"), {
        competitionId,
        activatedAt: serverTimestamp(),
      })
    } catch {
      setError("Could not set the active competition. Please try again.")
    }
  }

  if (!isAdmin) {
    return (
      <main className="flex-1 flex items-center justify-center px-12 py-8 bg-[#F6F6F6]">
        <p className="text-sm text-center text-[#57595A]">Log in as admin to manage competitions.</p>
      </main>
    )
  }

  return (
    <main className="flex-1 min-h-0 overflow-y-auto px-12 py-16 bg-[#F6F6F6]">
      <div className="flex items-center justify-between pb-8">
        <div className="flex flex-col gap-2">
          <p className="font-manrope font-bold text-[40px] text-[#57595A] leading-none">Competitions</p>
          <p className="text-lg text-[#57595A]">Create events and choose which one is live</p>
        </div>
        <button
          type="button"
          onClick={() => setIsAddModalOpen(true)}
          className="flex items-center gap-1.5 rounded-lg bg-[#FEEB35] px-4 py-2 font-semibold text-black"
        >
          <Plus size={18} />
          New Competition
        </button>
      </div>

      {error && <p className="text-sm text-red-600 pb-4">{error}</p>}

      <div className="flex flex-col gap-3">
        {isLoading ? (
          <div className="flex flex-col gap-3" aria-label="Loading competitions">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-[72px] w-full animate-pulse rounded-2xl bg-white" />
            ))}
          </div>
        ) : competitions.length === 0 ? (
          <p className="text-sm text-[#57595A]">No competitions yet — create one to get started.</p>
        ) : (
          competitions.map((competition) => {
            const isActive = competition.id === activeCompetitionId
            return (
              <div
                key={competition.id}
                className={`flex items-center justify-between gap-4 rounded-2xl border px-6 py-4 bg-white ${
                  isActive ? "border-[#FEEB35]" : "border-[#D2D3D3]"
                }`}
              >
                <div className="flex items-center gap-4">
                  <div className="flex items-center justify-center size-10 rounded-full bg-[#F6F6F6]">
                    <Calendar size={18} className="text-[#57595A]" />
                  </div>
                  <div className="flex flex-col">
                    <p className="font-manrope font-semibold text-base text-black">{competition.name}</p>
                    <p className="text-sm text-[#8E9090]">{formatDate(competition.date)}</p>
                  </div>
                </div>
                {isActive ? (
                  <span className="rounded-lg bg-[#FFFACE] px-4 py-2 text-sm font-semibold text-[#2D2D2D]">
                    Active
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSetActive(competition.id)}
                    className="rounded-lg border border-[#D2D3D3] px-4 py-2 text-sm font-semibold text-[#2D2D2D]"
                  >
                    Set Active
                  </button>
                )}
              </div>
            )
          })
        )}
      </div>

      <CompetitionModal open={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} />
    </main>
  )
}
