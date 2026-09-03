"use client"

import { useEffect, useState } from "react"
import { X } from "lucide-react"
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
} from "firebase/firestore"
import { db } from "@/lib/firebase"

function nowForInput() {
  const now = new Date()
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset())
  return now.toISOString().slice(0, 16)
}

type AddParticipantModalProps = {
  open: boolean
  onClose: () => void
  /** The competition this participant is registered into. */
  activeCompetitionId: string | null
}

export default function AddParticipantModal({ open, onClose, activeCompetitionId }: AddParticipantModalProps) {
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

    if (!activeCompetitionId) {
      setError("No active competition. Create and activate one on the Competitions page first.")
      return
    }

    setSubmitting(true)
    try {
      const normalizedEmail = email.trim().toLowerCase()

      // Reuse an existing identity if this person has competed before, so their history stays
      // linked to one participants/{personId} doc across every competition.
      const existingIdentitySnapshot = await getDocs(
        query(collection(db, "participants"), where("emailLower", "==", normalizedEmail), limit(1))
      )

      let personId: string
      if (!existingIdentitySnapshot.empty) {
        const existingIdentity = existingIdentitySnapshot.docs[0]
        personId = existingIdentity.id
        await setDoc(existingIdentity.ref, { name, email, emailLower: normalizedEmail }, { merge: true })
      } else {
        const identityRef = await addDoc(collection(db, "participants"), {
          name,
          email,
          emailLower: normalizedEmail,
          createdAt: serverTimestamp(),
        })
        personId = identityRef.id
      }

      const entryRef = doc(db, "competitionEntries", `${personId}_${activeCompetitionId}`)
      const existingEntry = await getDoc(entryRef)
      if (existingEntry.exists()) {
        setError(`${name || "This participant"} is already registered for this competition.`)
        return
      }

      const competitionSnapshot = await getDoc(doc(db, "competitions", activeCompetitionId))
      if (!competitionSnapshot.exists()) {
        setError("The active competition could not be found. Please try again.")
        return
      }
      const competitionData = competitionSnapshot.data()

      await setDoc(entryRef, {
        personId,
        competitionId: activeCompetitionId,
        name,
        email,
        competitionName: competitionData.name,
        competitionDate: competitionData.date,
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
