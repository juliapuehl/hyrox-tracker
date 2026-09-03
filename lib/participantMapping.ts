import type { DocumentData, QueryDocumentSnapshot } from "firebase/firestore"
import type { HyroxExercises, Participant } from "@/lib/types"

/** Maps a `competitionEntries` doc snapshot to the flattened `Participant` shape every page/component consumes. */
export function mapCompetitionEntryDoc(doc: QueryDocumentSnapshot<DocumentData>): Participant {
  const data = doc.data()
  return {
    id: doc.id,
    personId: data.personId,
    competitionId: data.competitionId,
    competitionName: data.competitionName,
    competitionDate: data.competitionDate.toDate(),
    name: data.name,
    email: data.email,
    startTime: data.startTime.toDate(),
    status: data.status,
    actualStartTime: data.actualStartTime?.toDate(),
    splits: data.splits
      ? (Object.fromEntries(
          Object.entries(data.splits as Record<string, { toDate: () => Date }>).map(([exercise, value]) => [
            exercise,
            value.toDate(),
          ])
        ) as Partial<Record<HyroxExercises, Date>>)
      : undefined,
  }
}
