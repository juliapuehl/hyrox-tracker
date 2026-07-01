"use client"

import { useState } from "react"
import { ChevronDown, ChevronUp, Users } from "lucide-react"
import type { Participant } from "@/lib/types"

type EmailEditorProps = {
  participants: Participant[]
}

const DEFAULT_SUBJECT = "Your Hyrox Start Time"
const DEFAULT_BODY = `Hi {{name}},

You are registered for the upcoming Hyrox Competition. Your scheduled start time is {{startTime}}.

Please arrive at least 15 minutes before your start time to warm up and check in.

We look forward to seeing you!

Best regards,
The Hyrox Team`

function formatStartTime(date: Date): string {
  return date.toLocaleString("de-CH", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export default function EmailEditor({ participants }: EmailEditorProps) {
  const [subject, setSubject] = useState(DEFAULT_SUBJECT)
  const [body, setBody] = useState(DEFAULT_BODY)
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<{ sent: number; failed: number } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [showRecipients, setShowRecipients] = useState(false)

  async function handleSend(e: React.FormEvent) {
    e.preventDefault()
    setSending(true)
    setError(null)
    setResult(null)

    try {
      const res = await fetch("/api/send-start-emails", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject,
          body,
          participants: participants.map((p) => ({
            name: p.name,
            email: p.email,
            startTime: formatStartTime(p.startTime),
          })),
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error ?? "Failed to send emails. Please try again.")
      } else {
        setResult({ sent: data.sent, failed: data.failed })
      }
    } catch {
      setError("Failed to send emails. Please try again.")
    } finally {
      setSending(false)
    }
  }

  return (
    <main className="flex-1 flex flex-col px-12 py-8 bg-[#F6F6F6] min-h-0 overflow-y-auto">
      <div className="flex flex-col gap-6 w-full max-w-2xl">

        <div className="flex flex-col gap-1">
          <h1 className="font-manrope font-bold text-lg uppercase text-black">Email Editor</h1>
          <p className="text-sm text-[#57595A]">
            Compose a start time notification to send to all participants at once.
          </p>
        </div>

        {/* Recipients summary */}
        <div className="flex flex-col bg-white border border-[#D2D3D3] rounded-2xl overflow-hidden">
          <button
            type="button"
            onClick={() => setShowRecipients((v) => !v)}
            className="flex items-center justify-between px-6 py-4 hover:bg-[#F6F6F6] transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center size-9 rounded-full bg-[rgba(93,154,141,0.15)]">
                <Users size={16} className="text-[#558C80]" />
              </div>
              <div className="flex flex-col items-start">
                <p className="font-manrope font-semibold text-sm text-[#2D2D2D]">
                  {participants.length} Recipient{participants.length !== 1 ? "s" : ""}
                </p>
                <p className="text-xs text-[#8E9090]">Click to {showRecipients ? "hide" : "view"} recipient list</p>
              </div>
            </div>
            {showRecipients ? <ChevronUp size={16} className="text-[#8E9090]" /> : <ChevronDown size={16} className="text-[#8E9090]" />}
          </button>

          {showRecipients && participants.length > 0 && (
            <div className="border-t border-[#EAEAEA] divide-y divide-[#EAEAEA]">
              {participants.map((p) => (
                <div key={p.id} className="flex items-center justify-between px-6 py-3">
                  <div className="flex flex-col">
                    <p className="text-sm font-manrope font-medium text-[#2D2D2D]">{p.name}</p>
                    <p className="text-xs text-[#8E9090]">{p.email}</p>
                  </div>
                  <p className="text-xs text-[#8E9090]">{formatStartTime(p.startTime)}</p>
                </div>
              ))}
            </div>
          )}

          {showRecipients && participants.length === 0 && (
            <div className="border-t border-[#EAEAEA] px-6 py-4">
              <p className="text-sm text-[#8E9090]">No participants registered yet.</p>
            </div>
          )}
        </div>

        {/* Placeholder hint */}
        <div className="rounded-xl bg-[#FFFBDC] border border-[#FEEB35] px-4 py-3">
          <p className="text-xs text-[#57595A]">
            Use <code className="font-mono bg-[#FEEB35]/40 px-1 rounded">{"{{name}}"}</code> and{" "}
            <code className="font-mono bg-[#FEEB35]/40 px-1 rounded">{"{{startTime}}"}</code> in your
            template — they will be replaced with each participant&apos;s details before sending.
          </p>
        </div>

        <form onSubmit={handleSend} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="font-manrope font-semibold text-xs uppercase text-[#8E9090]">Subject</label>
            <input
              type="text"
              value={subject}
              onChange={(e) => { setSubject(e.target.value); setResult(null) }}
              required
              className="rounded-xl border border-[#D2D3D3] bg-white px-4 py-3 text-sm text-[#2D2D2D] focus:outline-none focus:border-[#FEEB35]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-manrope font-semibold text-xs uppercase text-[#8E9090]">Body</label>
            <textarea
              value={body}
              onChange={(e) => { setBody(e.target.value); setResult(null) }}
              required
              rows={12}
              className="rounded-xl border border-[#D2D3D3] bg-white px-4 py-3 text-sm text-[#2D2D2D] focus:outline-none focus:border-[#FEEB35] resize-none leading-relaxed"
            />
          </div>

          <div className="flex items-center gap-4">
            <button
              type="submit"
              disabled={sending || participants.length === 0}
              className="rounded-lg bg-[#FEEB35] px-6 py-2.5 font-manrope font-semibold text-sm text-black disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {sending
                ? "Sending..."
                : `Send to All (${participants.length})`}
            </button>

            {result && (
              <p className="text-sm font-manrope text-[#558C80]">
                {result.sent} email{result.sent !== 1 ? "s" : ""} sent
                {result.failed > 0 ? `, ${result.failed} failed` : " successfully"}.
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
