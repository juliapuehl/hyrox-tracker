"use client"

import { useEffect, useState } from "react"
import { X } from "lucide-react"
import { addDoc, collection, Timestamp } from "firebase/firestore"
import { db } from "@/lib/firebase"

function nowForInput() {
  const now = new Date()
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset())
  return now.toISOString().slice(0, 16)
}

type AddParticipantModalProps = {
  open: boolean
  onClose: () => void
}

export default function AddParticipantModal({ open, onClose }: AddParticipantModalProps) {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [startTime, setStartTime] = useState(nowForInput())
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!open) return
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [open, onClose])

  if (!open) return null

  function resetAndClose() {
    setName("")
    setEmail("")
    setStartTime(nowForInput())
    setError(null)
    onClose()
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await addDoc(collection(db, "participants"), {
        name,
        email,
        startTime: Timestamp.fromDate(new Date(startTime)),
        status: "not started",
      })
      resetAndClose()
    } catch {
      setError("Could not save this participant. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
      onClick={resetAndClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-participant-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-[#D2D3D3] bg-white px-8 py-8"
      >
        <div className="flex items-center justify-between pb-6">
          <p id="add-participant-title" className="font-manrope font-semibold text-2xl text-[#57595A]">
            Add a Participant
          </p>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close"
            className="flex items-center justify-center size-8 rounded-full text-[#8E9090] hover:bg-[#F6F6F6]"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-manrope font-semibold text-xs uppercase text-[#8E9090]">Name</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="rounded-lg border border-[#D2D3D3] px-3 py-2 text-[#2D2D2D] focus:outline-none focus:border-[#FEEB35]"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-manrope font-semibold text-xs uppercase text-[#8E9090]">Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="rounded-lg border border-[#D2D3D3] px-3 py-2 text-[#2D2D2D] focus:outline-none focus:border-[#FEEB35]"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-manrope font-semibold text-xs uppercase text-[#8E9090]">Starting Time</span>
            <input
              type="datetime-local"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              required
              className="rounded-lg border border-[#D2D3D3] px-3 py-2 text-[#2D2D2D] focus:outline-none focus:border-[#FEEB35]"
            />
          </label>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={resetAndClose}
              className="flex-1 rounded-lg border border-[#D2D3D3] px-4 py-2 font-manrope font-semibold text-[#2D2D2D]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 rounded-lg bg-[#FEEB35] px-4 py-2 font-manrope font-semibold text-black disabled:opacity-40"
            >
              {submitting ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
