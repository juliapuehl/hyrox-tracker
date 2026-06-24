export type ParticipantStatus = "not started" | "in progress" | "finished"

export type Participant = {
  id: string
  name: string
  email: string
  startTime: Date
  status: ParticipantStatus
}
