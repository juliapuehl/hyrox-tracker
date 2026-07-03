"use client"

import { useState } from "react"
import { ChevronDown, ChevronUp, Users } from "lucide-react"
import type { HyroxExercises, Participant } from "@/lib/types"
import { HYROX_EXERCISE_ORDER, HYROX_EXERCISE_LABEL } from "@/lib/hyroxExercises"
import { formatDuration } from "@/lib/formatDuration"

type EmailEditorProps = {
  participants: Participant[]
}

type TemplateType = "startTime" | "results"

const DEFAULT_START_TIME_SUBJECT = "Your Hyrox Start Time"
const DEFAULT_START_TIME_BODY = `Hi {{name}},

You are registered for the upcoming Hyrox Competition. Your scheduled start time is {{startTime}}.

Please arrive at least 15 minutes before your start time to warm up and check in.

We look forward to seeing you!

Best regards,
The Hyrox Team`

const DEFAULT_RESULTS_SUBJECT = "Your Hyrox Results"
const DEFAULT_RESULTS_BODY = `Hi {{name}},

Congratulations on finishing the Hyrox Competition! Here are your split times:

{{splits}}

Total Time: {{totalTime}}

Great job out there!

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

function formatResults(participant: Participant): { splits: string; totalTime: string } {
  const startDate = participant.actualStartTime ?? null
  let totalMs = 0

  const lines = HYROX_EXERCISE_ORDER.map((exercise, index) => {
    const completedAt = participant.splits?.[exercise] ?? null
    const prevKey = index > 0 ? HYROX_EXERCISE_ORDER[index - 1] : null
    const startedAt = index === 0 ? startDate : prevKey ? participant.splits?.[prevKey] ?? null : null

    const durationMs = completedAt && startedAt ? completedAt.getTime() - startedAt.getTime() : null
    if (durationMs !== null) totalMs += durationMs

    const isRun = exercise.startsWith("Run")
    const label = isRun ? `Run ${Math.ceil((index + 1) / 2)}` : HYROX_EXERCISE_LABEL[exercise]

    return `${label}: ${durationMs !== null ? formatDuration(durationMs) : "—"}`
  })

  return { splits: lines.join("\n"), totalTime: totalMs > 0 ? formatDuration(totalMs) : "—" }
}

export default function EmailEditor({ participants }: EmailEditorProps) {
  const [templateType, setTemplateType] = useState<TemplateType>("startTime")

  const [startTimeSubject, setStartTimeSubject] = useState(DEFAULT_START_TIME_SUBJECT)
  const [startTimeBody, setStartTimeBody] = useState(DEFAULT_START_TIME_BODY)
  const [resultsSubject, setResultsSubject] = useState(DEFAULT_RESULTS_SUBJECT)
  const [resultsBody, setResultsBody] = useState(DEFAULT_RESULTS_BODY)

  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<{ sent: number; failed: number } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [showRecipients, setShowRecipients] = useState(false)

  const finishedParticipants = participants.filter((p) => p.status === "finished")
  const recipients = templateType === "startTime" ? participants : finishedParticipants

  const subject = templateType === "startTime" ? startTimeSubject : resultsSubject
  const body = templateType === "startTime" ? startTimeBody : resultsBody
  const setSubject = templateType === "startTime" ? setStartTimeSubject : setResultsSubject
  const setBody = templateType === "startTime" ? setStartTimeBody : setResultsBody

  function selectTemplate(type: TemplateType) {
    setTemplateType(type)
    setResult(null)
    setError(null)
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault()
    setSending(true)
    setError(null)
    setResult(null)

    try {
      const endpoint = templateType === "startTime" ? "/api/send-start-emails" : "/api/send-results-emails"
      const payloadParticipants =
        templateType === "startTime"
          ? recipients.map((p) => ({
              name: p.name,
              email: p.email,
              startTime: formatStartTime(p.startTime),
            }))
          : recipients.map((p) => ({
              name: p.name,
              email: p.email,
              ...formatResults(p),
              actualStartTime: p.actualStartTime?.toISOString(),
              pdfSplits: p.splits
                ? (Object.fromEntries(
                    Object.entries(p.splits).map(([exercise, date]) => [exercise, date.toISOString()])
                  ) as Partial<Record<HyroxExercises, string>>)
                : undefined,
            }))

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject,
          body,
          participants: payloadParticipants,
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
            Compose a message to send to participants at once.
          </p>
        </div>

        {/* Template switcher */}
        <div className="flex gap-2 p-1 bg-white border border-[#D2D3D3] rounded-xl w-fit">
          <button
            type="button"
            onClick={() => selectTemplate("startTime")}
            className={`px-4 py-2 rounded-lg font-manrope font-semibold text-sm transition-colors ${
              templateType === "startTime" ? "bg-[#FEEB35] text-black" : "text-[#8E9090] hover:text-[#2D2D2D]"
            }`}
          >
            Start Time
          </button>
          <button
            type="button"
            onClick={() => selectTemplate("results")}
            className={`px-4 py-2 rounded-lg font-manrope font-semibold text-sm transition-colors ${
              templateType === "results" ? "bg-[#FEEB35] text-black" : "text-[#8E9090] hover:text-[#2D2D2D]"
            }`}
          >
            Results
          </button>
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
                  {recipients.length} Recipient{recipients.length !== 1 ? "s" : ""}
                </p>
                <p className="text-xs text-[#8E9090]">
                  {templateType === "results" ? "Only finished participants — c" : "C"}lick to{" "}
                  {showRecipients ? "hide" : "view"} recipient list
                </p>
              </div>
            </div>
            {showRecipients ? <ChevronUp size={16} className="text-[#8E9090]" /> : <ChevronDown size={16} className="text-[#8E9090]" />}
          </button>

          {showRecipients && recipients.length > 0 && (
            <div className="border-t border-[#EAEAEA] divide-y divide-[#EAEAEA]">
              {recipients.map((p) => (
                <div key={p.id} className="flex items-center justify-between px-6 py-3">
                  <div className="flex flex-col">
                    <p className="text-sm font-manrope font-medium text-[#2D2D2D]">{p.name}</p>
                    <p className="text-xs text-[#8E9090]">{p.email}</p>
                  </div>
                  <p className="text-xs text-[#8E9090]">
                    {templateType === "startTime" ? formatStartTime(p.startTime) : formatResults(p).totalTime}
                  </p>
                </div>
              ))}
            </div>
          )}

          {showRecipients && recipients.length === 0 && (
            <div className="border-t border-[#EAEAEA] px-6 py-4">
              <p className="text-sm text-[#8E9090]">
                {templateType === "results" ? "No participants have finished yet." : "No participants registered yet."}
              </p>
            </div>
          )}
        </div>

        {/* Placeholder hint */}
        <div className="rounded-xl bg-[#FFFBDC] border border-[#FEEB35] px-4 py-3">
          <p className="text-xs text-[#57595A]">
            {templateType === "startTime" ? (
              <>
                Use <code className="font-mono bg-[#FEEB35]/40 px-1 rounded">{"{{name}}"}</code> and{" "}
                <code className="font-mono bg-[#FEEB35]/40 px-1 rounded">{"{{startTime}}"}</code> in your
                template — they will be replaced with each participant&apos;s details before sending.
              </>
            ) : (
              <>
                Use <code className="font-mono bg-[#FEEB35]/40 px-1 rounded">{"{{name}}"}</code>,{" "}
                <code className="font-mono bg-[#FEEB35]/40 px-1 rounded">{"{{splits}}"}</code> and{" "}
                <code className="font-mono bg-[#FEEB35]/40 px-1 rounded">{"{{totalTime}}"}</code> in your
                template — they will be replaced with each participant&apos;s full split time breakdown and
                total time before sending.
              </>
            )}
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
              disabled={sending || recipients.length === 0}
              className="rounded-lg bg-[#FEEB35] px-6 py-2.5 font-manrope font-semibold text-sm text-black disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {sending
                ? "Sending..."
                : `Send to All (${recipients.length})`}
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
