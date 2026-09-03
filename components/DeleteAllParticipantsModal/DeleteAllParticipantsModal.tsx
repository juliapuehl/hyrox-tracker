"use client"

import { useEffect, useState } from "react"
import { Trash2, X } from "lucide-react"
import { collection, deleteDoc, getDocs, query, where } from "firebase/firestore"
import { db } from "@/lib/firebase"

type DeleteAllParticipantsModalProps = {
  open: boolean
  onClose: () => void
  /** Only this competition's entries are deleted — other competitions' history is untouched. */
  activeCompetitionId: string | null
}

export default function DeleteAllParticipantsModal({
  open,
  onClose,
  activeCompetitionId,
}: DeleteAllParticipantsModalProps) {
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [open, onClose])

  if (!open) return null

  async function handleDeleteAll() {
    if (!activeCompetitionId) {
      setError("No active competition.")
      return
    }
    setDeleting(true)
    setError(null)
    try {
      const snapshot = await getDocs(
        query(collection(db, "competitionEntries"), where("competitionId", "==", activeCompetitionId))
      )
      await Promise.all(snapshot.docs.map((doc) => deleteDoc(doc.ref)))
      onClose()
    } catch {
      setError("Could not delete participants. Please try again.")
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-all-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-[#D2D3D3] bg-white px-8 py-8"
      >
        <div className="flex items-center justify-between pb-6">
          <p id="delete-all-title" className="font-manrope font-semibold text-2xl text-[#57595A]">
            Delete All Participants
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex items-center justify-center size-8 rounded-full text-[#8E9090] hover:bg-[#F6F6F6]"
          >
            <X size={20} />
          </button>
        </div>

        <p className="text-sm text-[#57595A] pb-6">
          This will permanently remove all participants from this competition. Their results from
          other competitions are kept. This action cannot be undone.
        </p>

        {error && <p className="text-sm text-red-600 pb-4">{error}</p>}

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-lg border border-[#D2D3D3] px-4 py-2 font-manrope font-semibold text-[#2D2D2D]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDeleteAll}
            disabled={deleting}
            className="flex-1 flex items-center justify-center gap-2 rounded-lg bg-red-500 px-4 py-2 font-manrope font-semibold text-white disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Trash2 size={16} />
            {deleting ? "Deleting..." : "Delete All"}
          </button>
        </div>
      </div>
    </div>
  )
}
