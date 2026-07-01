"use client"

import { useState } from "react"
import { Plus, Trash2 } from "lucide-react"

// components
import AddParticipantModal from "@/components/AddParticipantModal"
import DeleteAllParticipantsModal from "@/components/DeleteAllParticipantsModal"
import ParticipantListItem from "@/components/ParticipantListItem"
import type { Participant } from "@/lib/types"

type ParticipantStatProps = {
  count: number
  label: string
  labelClassName?: string
}

function ParticipantStat({ count, label, labelClassName }: ParticipantStatProps) {
  return (
    <div className="flex flex-col items-start gap-4">
      <p className="font-manrope font-extrabold text-[32px] text-center text-[#2D2D2D]">{count}</p>
      <p className={`font-manrope font-semibold text-xs whitespace-nowrap ${labelClassName ?? "text-[#8E9090]"}`}>
        {label}
      </p>
    </div>
  )
}

type ParticipantsSidebarProps = {
  participants?: Participant[]
  /** When provided, stats are computed from this list instead of participants. Use when participants is pre-filtered. */
  statsParticipants?: Participant[]
  isLoading?: boolean
  canAddParticipant?: boolean
  selectedParticipantId?: string | null
  onSelectParticipant?: (participant: Participant) => void
  /** When provided, each list item shows this string instead of the status dot + label. */
  getSecondaryLabel?: (participant: Participant) => string
  /** Hide the stats footer (not started / in progress / finished counts). Defaults to true. */
  showStats?: boolean
}

export default function ParticipantsSidebar({
  participants = [],
  statsParticipants,
  isLoading = false,
  canAddParticipant = false,
  selectedParticipantId = null,
  onSelectParticipant,
  getSecondaryLabel,
  showStats = true,
}: ParticipantsSidebarProps) {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [isDeleteAllModalOpen, setIsDeleteAllModalOpen] = useState(false)

  const statsSource = statsParticipants ?? participants
  const notStarted = statsSource.filter((participant) => participant.status === "not started").length
  const inProgress = statsSource.filter((participant) => participant.status === "in progress").length
  const finished = statsSource.filter((participant) => participant.status === "finished").length

  return (
    <aside className="w-[408px] border-r border-[#D2D3D3] bg-white px-12 py-8 flex flex-col min-h-0">
      <div className="flex items-center justify-between pb-6 shrink-0">
        <h2 className="font-manrope font-bold text-lg uppercase text-black">Participants</h2>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!canAddParticipant}
            aria-label="Delete all participants"
            onClick={() => setIsDeleteAllModalOpen(true)}
            className="flex items-center justify-center size-9 rounded bg-[#F6F6F6] border border-[#D2D3D3] text-red-500 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Trash2 size={16} />
          </button>
          <button
            type="button"
            disabled={!canAddParticipant}
            aria-label="Add a participant"
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center justify-center size-9 rounded bg-[#FEEB35] disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Plus size={20} />
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 flex flex-col gap-3 pr-1 overflow-y-auto">
        {isLoading ? (
          <div className="flex flex-col gap-3" aria-label="Loading participants">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-[57px] w-full animate-pulse rounded-2xl bg-[#F6F6F6]" />
            ))}
          </div>
        ) : participants.length === 0 ? (
          <p className="text-center text-sm text-[#57595A]">No participants added yet</p>
        ) : (
          participants.map((participant) => (
            <ParticipantListItem
              key={participant.id}
              name={participant.name}
              status={participant.status}
              highlighted={participant.id === selectedParticipantId}
              secondaryLabel={getSecondaryLabel?.(participant)}
              onClick={() => onSelectParticipant?.(participant)}
            />
          ))
        )}
      </div>

      {showStats && (
        <div className="flex flex-col gap-6 w-full max-w-[311px] shrink-0">
          <div className="h-px w-full bg-[#D2D3D3]" />
          <div className="flex items-center justify-between w-full">
            <ParticipantStat count={notStarted} label="NOT STARTED" />
            <ParticipantStat count={inProgress} label="IN PROGRESS" />
            <ParticipantStat count={finished} label="FINISHED" labelClassName="text-[#558C80]" />
          </div>
        </div>
      )}

      <AddParticipantModal open={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} />
      <DeleteAllParticipantsModal open={isDeleteAllModalOpen} onClose={() => setIsDeleteAllModalOpen(false)} />
    </aside>
  )
}
