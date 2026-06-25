import { HYROX_EXERCISE_ORDER } from "@/lib/hyroxExercises"
import type { HyroxExercises, Participant } from "@/lib/types"

export type SplitEntry = {
  exercise: HyroxExercises
  durationMs: number
}

export function getSegmentStart(participant: Participant, index: number): Date | undefined {
  if (index === 0) return participant.actualStartTime
  return participant.splits?.[HYROX_EXERCISE_ORDER[index - 1]]
}

export function getCompletedSplits(participant: Participant): SplitEntry[] {
  return HYROX_EXERCISE_ORDER.reduce<SplitEntry[]>((entries, exercise, index) => {
    const completedAt = participant.splits?.[exercise]
    const startedAt = getSegmentStart(participant, index)
    if (completedAt && startedAt) {
      entries.push({ exercise, durationMs: completedAt.getTime() - startedAt.getTime() })
    }
    return entries
  }, [])
}

export function getTotalDurationMs(participant: Participant): number | null {
  if (participant.status !== "finished" || !participant.actualStartTime) return null
  const lastExercise = HYROX_EXERCISE_ORDER[HYROX_EXERCISE_ORDER.length - 1]
  const finishedAt = participant.splits?.[lastExercise]
  if (!finishedAt) return null
  return finishedAt.getTime() - participant.actualStartTime.getTime()
}
