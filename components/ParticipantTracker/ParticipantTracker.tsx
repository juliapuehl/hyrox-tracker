"use client";

import { useEffect, useRef, useState } from "react";
import {
  deleteField,
  doc,
  getDoc,
  Timestamp,
  updateDoc,
} from "firebase/firestore";
import {
  CheckCircle2,
  Play,
  RefreshCw,
  Rewind,
  SkipForward,
} from "lucide-react";
import { db } from "@/lib/firebase";
import { formatDuration } from "@/lib/formatDuration";
import {
  HYROX_EXERCISE_DISTANCE,
  HYROX_EXERCISE_LABEL,
  HYROX_EXERCISE_ORDER,
} from "@/lib/hyroxExercises";
import { getSegmentStart, getTotalDurationMs } from "@/lib/results";
import {
  DEFAULT_RESULTS_BODY,
  DEFAULT_RESULTS_SUBJECT,
  sendResultsEmails,
} from "@/lib/resultsEmail";
import type {
  HyroxExercises,
  Participant,
  ParticipantStatus,
} from "@/lib/types";

type ParticipantTrackerProps = {
  participant: Participant;
};

// Gives volunteers a window to correct a mis-tap (Undo) before the results email goes out.
const RESULTS_EMAIL_DELAY_MS = 30 * 1000;

function statusStyles(status: ParticipantStatus) {
  if (status === "finished")
    return { dot: "bg-[#2E7566]", text: "text-[#2E7566]" };
  if (status === "in progress")
    return { dot: "bg-[#FEEB35]", text: "text-[#2D2D2D]" };
  return { dot: "bg-[#D2D3D3]", text: "text-[#8E9090]" };
}

function toFirestoreSplits(splits: Partial<Record<HyroxExercises, Date>>) {
  return Object.fromEntries(
    Object.entries(splits).map(([exercise, date]) => [
      exercise,
      Timestamp.fromDate(date as Date),
    ]),
  );
}

export default function ParticipantTracker({
  participant,
}: ParticipantTrackerProps) {
  const [now, setNow] = useState(() => new Date());
  const [error, setError] = useState<string | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const currentRowRef = useRef<HTMLDivElement | null>(null);
  const splitsListRef = useRef<HTMLDivElement | null>(null);
  // Keyed by participant (competitionEntries doc) id so two participants finishing within the
  // delay window on the same device don't cancel each other's pending email.
  const pendingResultsEmailsRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map(),
  );

  useEffect(() => {
    if (participant.status !== "in progress") return;
    const interval = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(interval);
  }, [participant.status]);

  const splits = participant.splits ?? {};
  const completedCount = Object.keys(splits).length;

  useEffect(() => {
    const row = currentRowRef.current;
    const container = splitsListRef.current;
    if (!row || !container) return;
    const rowRect = row.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    const isFullyVisible =
      rowRect.top >= containerRect.top &&
      rowRect.bottom <= containerRect.bottom;
    if (!isFullyVisible) {
      row.scrollIntoView({ block: "start", behavior: "smooth" });
    }
  }, [completedCount, participant.status]);
  const currentExercise: HyroxExercises | undefined =
    HYROX_EXERCISE_ORDER[completedCount];
  const nextExercise: HyroxExercises | undefined =
    HYROX_EXERCISE_ORDER[completedCount + 1];
  const progressPercent = Math.round(
    (completedCount / HYROX_EXERCISE_ORDER.length) * 100,
  );

  const participantRef = doc(db, "competitionEntries", participant.id);

  // Scheduled client-side so it survives switching to a different participant in the sidebar;
  // re-checks Firestore right before sending in case the finish was undone in the meantime.
  // Keyed by participant id so finishing a different participant within the delay window
  // doesn't cancel this one's pending email.
  function scheduleResultsEmail(
    finalSplits: Partial<Record<HyroxExercises, Date>>,
  ) {
    const pending = pendingResultsEmailsRef.current;
    const existing = pending.get(participant.id);
    if (existing) clearTimeout(existing);
    pending.set(
      participant.id,
      setTimeout(async () => {
        pending.delete(participant.id);
        const snapshot = await getDoc(participantRef);
        if (!snapshot.exists() || snapshot.data().status !== "finished") return;
        try {
          await sendResultsEmails(
            [
              {
                name: participant.name,
                email: participant.email,
                actualStartTime: participant.actualStartTime,
                splits: finalSplits,
              },
            ],
            DEFAULT_RESULTS_SUBJECT,
            DEFAULT_RESULTS_BODY,
          );
        } catch {
          // Best-effort: the admin can still resend from the Email Editor's Results tab.
        }
      }, RESULTS_EMAIL_DELAY_MS),
    );
  }

  async function handleStart() {
    setError(null);
    try {
      await updateDoc(participantRef, {
        status: "in progress",
        actualStartTime: Timestamp.now(),
      });
    } catch {
      setError("Could not start the timer. Please try again.");
    }
  }

  async function handleNext() {
    if (!currentExercise) return;
    setError(null);
    const newSplits = { ...splits, [currentExercise]: new Date() };
    const isLastSegment = completedCount + 1 === HYROX_EXERCISE_ORDER.length;
    try {
      await updateDoc(participantRef, {
        splits: toFirestoreSplits(newSplits),
        ...(isLastSegment ? { status: "finished" } : {}),
      });
      if (isLastSegment) scheduleResultsEmail(newSplits);
    } catch {
      setError("Could not save this split. Please try again.");
    }
  }

  async function handleUndo() {
    if (completedCount === 0) return;
    setError(null);
    const lastExercise = HYROX_EXERCISE_ORDER[completedCount - 1];
    const remainingSplits = { ...splits };
    delete remainingSplits[lastExercise];
    try {
      await updateDoc(participantRef, {
        splits: toFirestoreSplits(remainingSplits),
        ...(participant.status === "finished" ? { status: "in progress" } : {}),
      });
      if (participant.status === "finished") {
        const pending = pendingResultsEmailsRef.current.get(participant.id);
        if (pending) {
          clearTimeout(pending);
          pendingResultsEmailsRef.current.delete(participant.id);
        }
      }
    } catch {
      setError("Could not undo the last split. Please try again.");
    }
  }

  async function handleReset() {
    setShowResetConfirm(false);
    setError(null);
    try {
      await updateDoc(participantRef, {
        status: "not started",
        splits: {},
        actualStartTime: deleteField(),
      });
    } catch {
      setError("Could not reset this participant. Please try again.");
    }
  }

  const status = statusStyles(participant.status);

  return (
    <main className="flex-1 min-h-0 flex flex-col gap-4 px-12 py-16 bg-[#F6F6F6]">
      <div className="flex items-start justify-between pb-8 shrink-0">
        <div className="flex flex-col gap-2">
          <p className="font-manrope font-semibold text-[40px] text-[#000000] leading-none">
            {participant.name.toUpperCase()}
          </p>
          <div className="flex items-center gap-2">
            <span className={`size-3 rounded-full ${status.dot}`} />
            <p
              className={`font-manrope font-semibold text-xs whitespace-nowrap ${status.text}`}
            >
              {participant.status.toUpperCase()}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowResetConfirm(true)}
          className="flex items-center gap-1.5 rounded-lg border border-[#57595A] px-[17px] py-[9px] shadow-[2px_2px_4px_0px_rgba(0,0,0,0.35)] text-[#57595A]"
        >
          <RefreshCw size={18} />
          <span className="font-semibold text-[12.8px]">Reset Participant</span>
        </button>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex-1 min-h-0 grid grid-cols-3 gap-4">
        <div className="col-span-1 flex flex-col gap-3 min-h-0">
          <p className="font-bold text-sm uppercase text-[#57595A] shrink-0">
            Segment Splits
          </p>
          <div
            ref={splitsListRef}
            className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-2.5 pr-1"
          >
            {HYROX_EXERCISE_ORDER.map((exercise, index) => {
              const isCompleted = index < completedCount;
              const isCurrent =
                index === completedCount &&
                participant.status === "in progress";
              const completedAt = splits[exercise];
              const startedAt = getSegmentStart(participant, index);
              const durationLabel =
                isCompleted && completedAt && startedAt
                  ? formatDuration(completedAt.getTime() - startedAt.getTime())
                  : "- : --";

              const rowStyles = isCompleted
                ? {
                    row: "bg-[#F0F8F6] border-[#EAEAEA]",
                    badge: "bg-[rgba(85,140,128,0.7)] text-[#2D2D2D]",
                    label: "text-[#2D2D2D]",
                    time: "text-[#2D2D2D]",
                  }
                : isCurrent
                  ? {
                      row: "bg-[#FFFDE8] border-[#FEEB35]",
                      badge: "bg-[#FEEB35] text-black",
                      label: "text-[#2D2D2D]",
                      time: "text-[#2D2D2D]",
                    }
                  : {
                      row: "bg-[#F6F6F6] border-transparent",
                      badge: "bg-[#EAEAEA] text-[#8E9090]",
                      label: "text-[#8E9090]",
                      time: "text-[#B1B2B2]",
                    };

              return (
                <div
                  key={exercise}
                  ref={isCurrent ? currentRowRef : undefined}
                  className={`flex items-center justify-between px-[13px] py-[9px] rounded-lg border ${rowStyles.row}`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`flex items-center justify-center size-5 rounded-full ${rowStyles.badge}`}
                    >
                      <span className="font-bold text-[9.6px]">
                        {index + 1}
                      </span>
                    </span>
                    <span
                      className={`font-semibold text-[12.48px] ${rowStyles.label}`}
                    >
                      {HYROX_EXERCISE_LABEL[exercise]}
                    </span>
                    <span className="text-[11.2px] text-[#B1B2B2]">
                      {HYROX_EXERCISE_DISTANCE[exercise]}
                    </span>
                  </div>
                  <span className={`text-[12.48px] ${rowStyles.time}`}>
                    {durationLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="col-span-2 flex flex-col gap-4 min-h-0">
          {participant.status === "not started" && currentExercise && (
            <>
              <div className="flex flex-col gap-4 items-center justify-center bg-white rounded-2xl shadow-[2px_2px_2px_0px_rgba(0,0,0,0.25)] py-16 px-8">
                <div className="flex items-center justify-center size-16 rounded-full bg-[rgba(93,154,141,0.25)] border border-[#EAEAEA] shadow-sm">
                  <Play
                    size={24}
                    className="text-[#558C80]"
                    fill="currentColor"
                  />
                </div>
                <div className="flex flex-col items-center gap-0">
                  <p className="font-manrope font-semibold text-2xl text-[#57595A]">
                    Ready to start
                  </p>
                  <p className="font-bold text-sm text-[#8E9090]">
                    {HYROX_EXERCISE_LABEL[currentExercise]} -{" "}
                    {HYROX_EXERCISE_DISTANCE[currentExercise]}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleStart}
                className="w-full rounded-lg bg-[#FEEB35] py-4 flex items-center justify-center gap-1.5"
              >
                <Play size={18} fill="currentColor" />
                <span className="font-semibold text-[22px] text-black">
                  Start
                </span>
              </button>
            </>
          )}

          {participant.status === "in progress" && currentExercise && (
            <>
              <div className="flex flex-col gap-4 items-center justify-center bg-white rounded-2xl shadow-[2px_2px_2px_0px_rgba(0,0,0,0.25)] py-10 px-8">
                <span className="rounded-full bg-[#EAEAEA] px-4 py-2 font-semibold text-sm text-[#57595A] uppercase">
                  {HYROX_EXERCISE_LABEL[currentExercise]} -{" "}
                  {HYROX_EXERCISE_DISTANCE[currentExercise]}
                </span>
                <p className="font-manrope font-extrabold text-[56px] text-[#2D2D2D] leading-none">
                  {formatDuration(
                    now.getTime() -
                      (getSegmentStart(
                        participant,
                        completedCount,
                      )?.getTime() ?? now.getTime()),
                  )}
                </p>
                <div className="flex flex-col items-center gap-0">
                  <p className="text-sm text-[#8E9090]">Total elapsed:</p>
                  <p className="font-manrope font-semibold text-2xl text-[#57595A]">
                    {formatDuration(
                      now.getTime() -
                        (participant.actualStartTime?.getTime() ??
                          now.getTime()),
                    )}
                  </p>
                </div>
              </div>
              <div className="flex-1 min-h-0 flex gap-4">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={completedCount === 0}
                  className="flex-1 rounded-lg border border-[#E8B4B4] bg-[#F9E4E4] disabled:opacity-50 py-4 flex items-center justify-center gap-1.5"
                >
                  <Rewind size={18} className="text-[#8E3B3B]" />
                  <span className="font-semibold text-[#8E3B3B]">Undo</span>
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  className="flex-1 rounded-lg bg-[#FEEB35] py-4 flex items-center justify-center gap-1.5"
                >
                  <span className="font-semibold text-black">
                    {nextExercise
                      ? HYROX_EXERCISE_LABEL[nextExercise]
                      : "Finish"}
                  </span>
                  <SkipForward size={18} />
                </button>
              </div>
            </>
          )}

          {participant.status === "finished" && (
            <>
              <div className="flex flex-col gap-4 items-center justify-center bg-white rounded-2xl shadow-[2px_2px_2px_0px_rgba(0,0,0,0.25)] py-10 px-8">
                <div className="flex items-center justify-center size-16 rounded-full bg-[rgba(93,154,141,0.25)] border border-[#EAEAEA] shadow-sm">
                  <CheckCircle2 size={24} className="text-[#558C80]" />
                </div>
                <p className="font-manrope font-semibold text-2xl text-[#57595A]">
                  Finished! 🎉
                </p>
                <div className="flex flex-col items-center gap-0">
                  <p className="text-sm text-[#8E9090]">Total time:</p>
                  <p className="font-manrope font-extrabold text-[40px] text-[#2D2D2D]">
                    {formatDuration(getTotalDurationMs(participant) ?? 0)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleUndo}
                className="w-full rounded-lg border border-[#E8B4B4] bg-[#F9E4E4] py-4 flex items-center justify-center gap-1.5"
              >
                <Rewind size={18} className="text-[#8E3B3B]" />
                <span className="font-semibold text-[#8E3B3B]">
                  Undo last segment
                </span>
              </button>
            </>
          )}
        </div>
      </div>

      {showResetConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
          onClick={() => setShowResetConfirm(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-participant-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-[#D2D3D3] bg-white px-8 py-8"
          >
            <p
              id="reset-participant-title"
              className="font-manrope font-semibold text-2xl text-[#57595A] pb-2"
            >
              Reset Participant
            </p>
            <p className="text-sm text-[#8E9090] pb-6">
              Reset {participant.name}&apos;s progress in this competition? This
              clears all recorded split times.
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="flex-1 rounded-lg border border-[#D2D3D3] px-4 py-2 font-manrope font-semibold text-[#2D2D2D]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="flex-1 rounded-lg border border-[#E8B4B4] bg-[#F9E4E4] px-4 py-2 font-manrope font-semibold text-[#8E3B3B]"
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
