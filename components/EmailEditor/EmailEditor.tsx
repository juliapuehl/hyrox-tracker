"use client"

import { useState } from "react"
import { Mail } from "lucide-react"
import type { Participant } from "@/lib/types"

type EmailEditorProps = {
  participant: Participant
}

export default function EmailEditor({ participant }: EmailEditorProps) {
  const [subject, setSubject] = useState("Your Hyrox Results")
  const [body, setBody] = useState(
    `Hi ${participant.name},\n\nThank you for participating in the Hyrox Competition! We're thrilled to share your results with you.\n\nPlease find your personal result summary attached to this email as a PDF.\n\nGreat effort and we hope to see you at the next event!\n\nBest regards,\nThe Hyrox Team`
  )
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSend(e: React.FormEvent) {
    e.preventDefault()
    setSending(true)
    setError(null)
    try {
      const res = await fetch("/api/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: participant.email,
          subject,
          body,
          participant: {
            name: participant.name,
            email: participant.email,
            actualStartTime: participant.actualStartTime?.toISOString(),
            splits: participant.splits
              ? Object.fromEntries(
                  Object.entries(participant.splits).map(([k, v]) => [k, (v as Date).toISOString()])
                )
              : undefined,
          },
        }),
      })
      if (!res.ok) {
        const data = await res.json()
        setError(data.error ?? "Failed to send email. Please try again.")
      } else {
        setSent(true)
      }
    } catch {
      setError("Failed to send email. Please try again.")
    } finally {
      setSending(false)
    }
  }

  return (
    <main className="flex-1 flex flex-col px-12 py-8 bg-[#F6F6F6] min-h-0 overflow-y-auto">
      <div className="flex flex-col gap-6 w-full max-w-2xl">

        <div className="flex flex-col gap-1">
          <h1 className="font-manrope font-bold text-lg uppercase text-black">Email Editor</h1>
          <p className="text-sm text-[#57595A]">Compose the results email for this participant.</p>
        </div>

        <div className="flex items-center gap-3 bg-white border border-[#D2D3D3] rounded-2xl px-6 py-4">
          <div className="flex items-center justify-center size-9 rounded-full bg-[rgba(93,154,141,0.15)]">
            <Mail size={16} className="text-[#558C80]" />
          </div>
          <div className="flex flex-col">
            <p className="font-manrope font-semibold text-sm text-[#2D2D2D]">{participant.name}</p>
            <p className="text-xs text-[#8E9090]">{participant.email}</p>
          </div>
        </div>

        <form onSubmit={handleSend} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="font-manrope font-semibold text-xs uppercase text-[#8E9090]">Subject</label>
            <input
              type="text"
              value={subject}
              onChange={(e) => { setSubject(e.target.value); setSent(false) }}
              required
              className="rounded-xl border border-[#D2D3D3] bg-white px-4 py-3 text-sm text-[#2D2D2D] focus:outline-none focus:border-[#FEEB35]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-manrope font-semibold text-xs uppercase text-[#8E9090]">Body</label>
            <textarea
              value={body}
              onChange={(e) => { setBody(e.target.value); setSent(false) }}
              required
              rows={12}
              className="rounded-xl border border-[#D2D3D3] bg-white px-4 py-3 text-sm text-[#2D2D2D] focus:outline-none focus:border-[#FEEB35] resize-none leading-relaxed"
            />
          </div>

          <div className="flex items-center gap-4">
            <button
              type="submit"
              disabled={sending || sent}
              className="rounded-lg bg-[#FEEB35] px-6 py-2.5 font-manrope font-semibold text-sm text-black disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {sending ? "Sending..." : sent ? "Sent!" : "Send Email"}
            </button>
            {sent && (
              <p className="text-sm font-manrope text-[#558C80]">
                Email sent to {participant.email}.
              </p>
            )}
            {error && (
              <p className="text-sm font-manrope text-red-600">{error}</p>
            )}
          </div>
        </form>
      </div>
    </main>
  )
}
