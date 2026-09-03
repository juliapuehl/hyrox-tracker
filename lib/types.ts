export type ParticipantStatus = "not started" | "in progress" | "finished"

export type HyroxExercises =
  | "Run1"
  | "SkiErg"
  | "Run2"
  | "Sled Push"
  | "Run3"
  | "Sled Pull"
  | "Run4"
  | "Burpee Broad Jump"
  | "Run5"
  | "Rowing"
  | "Run6"
  | "Farmer's Carry"
  | "Run7"
  | "Sandbag Lunges"
  | "Run8"
  | "Wall Balls"

/** A flattened view of one person's entry in one competition (a `competitionEntries` doc). */
export type Participant = {
  /** The `competitionEntries` doc id (`${personId}_${competitionId}`). */
  id: string
  /** Links back to the `participants/{personId}` identity doc — use for the history-page link. */
  personId: string
  competitionId: string
  /** Denormalized from `competitions/{competitionId}` at entry-creation time. */
  competitionName: string
  competitionDate: Date
  name: string
  email: string
  startTime: Date
  status: ParticipantStatus
  /** Set when the participant's timer is started; the reference point for elapsed-time math. */
  actualStartTime?: Date
  /** Completion timestamp for each finished segment. */
  splits?: Partial<Record<HyroxExercises, Date>>
}

/** A single event/day — `competitions/{id}`. */
export type Competition = {
  id: string
  name: string
  date: Date
  createdAt: Date
}

/** A person's identity, shared across all their competitions — `participants/{personId}`. */
export type ParticipantIdentity = {
  id: string
  name: string
  email: string
  createdAt: Date
}
