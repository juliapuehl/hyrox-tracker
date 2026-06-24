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

export type Participant = {
  id: string
  name: string
  email: string
  startTime: Date
  status: ParticipantStatus
  /** Set when the participant's timer is started; the reference point for elapsed-time math. */
  actualStartTime?: Date
  /** Completion timestamp for each finished segment. */
  splits?: Partial<Record<HyroxExercises, Date>>
}
