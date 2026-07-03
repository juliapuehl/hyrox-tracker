import { HYROX_EXERCISE_ORDER, HYROX_EXERCISE_LABEL } from "@/lib/hyroxExercises"
import { formatDuration } from "@/lib/formatDuration"
import type { HyroxExercises, Participant } from "@/lib/types"

export const DEFAULT_RESULTS_SUBJECT = "Your Hyrox Results"
export const DEFAULT_RESULTS_BODY = `Hi {{name}},

Congratulations on finishing the Hyrox Competition! Here are your split times:

{{splits}}

Total Time: {{totalTime}}

Great job out there!

Best regards,
The Hyrox Team`

type ResultsSource = Pick<Participant, "actualStartTime" | "splits">

export function formatResults(participant: ResultsSource): { splits: string; totalTime: string } {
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

export type ResultsEmailRecipient = Pick<Participant, "name" | "email" | "actualStartTime" | "splits">

function buildResultsEmailPayload(participant: ResultsEmailRecipient) {
  return {
    name: participant.name,
    email: participant.email,
    ...formatResults(participant),
    actualStartTime: participant.actualStartTime?.toISOString(),
    pdfSplits: participant.splits
      ? (Object.fromEntries(
          Object.entries(participant.splits).map(([exercise, date]) => [exercise, (date as Date).toISOString()])
        ) as Partial<Record<HyroxExercises, string>>)
      : undefined,
  }
}

export async function sendResultsEmails(
  participants: ResultsEmailRecipient[],
  subject: string,
  body: string
): Promise<{ sent: number; failed: number }> {
  const res = await fetch("/api/send-results-emails", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      subject,
      body,
      participants: participants.map(buildResultsEmailPayload),
    }),
  })

  const data = await res.json()
  if (!res.ok) throw new Error(data.error ?? "Failed to send emails.")
  return { sent: data.sent, failed: data.failed }
}
