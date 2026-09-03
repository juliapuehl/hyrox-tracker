"use client"

import { useEffect, useState } from "react"
import { Plus, Trash2 } from "lucide-react"
import { deleteDoc, deleteField, doc, updateDoc } from "firebase/firestore"

// components
import AddParticipantModal from "@/components/AddParticipantModal"
import DeleteAllParticipantsModal from "@/components/DeleteAllParticipantsModal"
import ParticipantListItem from "@/components/ParticipantListItem"
import { db } from "@/lib/firebase"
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
  /** The competition new participants get added to / "Delete All" is scoped to. */
  activeCompetitionId?: string | null
  selectedParticipantId?: string | null
  onSelectParticipant?: (participant: Participant) => void
  /** When provided, each list item shows this string instead of the status dot + label. */
  getSecondaryLabel?: (participant: Participant) => string
  /** Hide the stats footer (not started / in progress / finished counts). Defaults to true. */
  showStats?: boolean
  /** Double-click a row to reveal delete/reset icons for that participant. Defaults to false — opt in per page. */
  enableRowActions?: boolean
}

export default function ParticipantsSidebar({
  participants = [],
  statsParticipants,
  isLoading = false,
  canAddParticipant = false,
  activeCompetitionId = null,
  selectedParticipantId = null,
  onSelectParticipant,
  getSecondaryLabel,
  showStats = true,
  enableRowActions = false,
}: ParticipantsSidebarProps) {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [isDeleteAllModalOpen, setIsDeleteAllModalOpen] = useState(false)
  const [editingParticipantId, setEditingParticipantId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [pendingAction, setPendingAction] = useState<{ type: "delete" | "reset"; participant: Participant } | null>(null)

  const statsSource = statsParticipants ?? participants
  const notStarted = statsSource.filter((participant) => participant.status === "not started").length
  const inProgress = statsSource.filter((participant) => participant.status === "in progress").length
  const finished = statsSource.filter((participant) => participant.status === "finished").length

  useEffect(() => {
    if (!pendingAction) return
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setPendingAction(null)
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [pendingAction])

  function requestDelete(participant: Participant) {
    setEditingParticipantId(null)
    setPendingAction({ type: "delete", participant })
  }

  function requestReset(participant: Participant) {
    setEditingParticipantId(null)
    setPendingAction({ type: "reset", participant })
  }

  async function handleConfirmPendingAction() {
    if (!pendingAction) return
    const { type, participant } = pendingAction
    setActionError(null)
    try {
      if (type === "delete") {
        await deleteDoc(doc(db, "competitionEntries", participant.id))
      } else {
        await updateDoc(doc(db, "competitionEntries", participant.id), {
          status: "not started",
          splits: {},
          actualStartTime: deleteField(),
        })
      }
    } catch {
      setActionError(`Could not ${type} participant. Please try again.`)
    }
    setPendingAction(null)
  }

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

      {actionError && <p className="text-sm text-red-600 pb-3 shrink-0">{actionError}</p>}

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
              isEditing={enableRowActions && editingParticipantId === participant.id}
              onEnterEditMode={enableRowActions ? () => setEditingParticipantId(participant.id) : undefined}
              onExitEditMode={enableRowActions ? () => setEditingParticipantId(null) : undefined}
              canDelete={canAddParticipant}
              onDelete={enableRowActions ? () => requestDelete(participant) : undefined}
              onReset={enableRowActions ? () => requestReset(participant) : undefined}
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

      <AddParticipantModal
        open={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        activeCompetitionId={activeCompetitionId}
      />
      <DeleteAllParticipantsModal
        open={isDeleteAllModalOpen}
        onClose={() => setIsDeleteAllModalOpen(false)}
        activeCompetitionId={activeCompetitionId}
      />

      {pendingAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
          onClick={() => setPendingAction(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="participant-action-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-[#D2D3D3] bg-white px-8 py-8"
          >
            <p id="participant-action-title" className="font-manrope font-semibold text-2xl text-[#57595A] pb-2">
              {pendingAction.type === "delete" ? "Delete Participant" : "Reset Participant"}
            </p>
            <p className="text-sm text-[#8E9090] pb-6">
              {pendingAction.type === "delete"
                ? `Remove ${pendingAction.participant.name} from this competition? Their results from other competitions are kept. This cannot be undone.`
                : `Reset ${pendingAction.participant.name}'s progress in this competition? This clears all recorded split times.`}
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="flex-1 rounded-lg border border-[#D2D3D3] px-4 py-2 font-manrope font-semibold text-[#2D2D2D]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmPendingAction}
                className="flex-1 rounded-lg border border-[#E8B4B4] bg-[#F9E4E4] px-4 py-2 font-manrope font-semibold text-[#8E3B3B]"
              >
                {pendingAction.type === "delete" ? "Delete" : "Reset"}
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  )
}
