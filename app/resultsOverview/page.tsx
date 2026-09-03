"use client";

import { useEffect, useState } from "react";
import { collection, onSnapshot, orderBy, query, where } from "firebase/firestore";
import { Award, Users, Zap } from "lucide-react";

// components
import Leaderboard from "@/components/Leaderboard";
import StatCard from "@/components/StatCard";
import { db } from "@/lib/firebase";
import { formatDuration } from "@/lib/formatDuration";
import { getTotalDurationMs } from "@/lib/results";
import { useActiveCompetitionId } from "@/lib/activeCompetition";
import { mapCompetitionEntryDoc } from "@/lib/participantMapping";
import type { Participant } from "@/lib/types";

export default function ResultsOverviewPage() {
  const { activeCompetitionId, isLoading: isLoadingActiveCompetition } = useActiveCompetitionId();
  const [rawParticipants, setRawParticipants] = useState<Participant[]>([]);
  const [isLoadingParticipants, setIsLoadingParticipants] = useState(true);

  useEffect(() => {
    if (!activeCompetitionId) return;
    const participantsQuery = query(
      collection(db, "competitionEntries"),
      where("competitionId", "==", activeCompetitionId),
      orderBy("startTime"),
    );
    return onSnapshot(participantsQuery, (snapshot) => {
      setRawParticipants(snapshot.docs.map(mapCompetitionEntryDoc));
      setIsLoadingParticipants(false);
    });
  }, [activeCompetitionId]);

  const participants = activeCompetitionId ? rawParticipants : [];
  const isLoading = isLoadingActiveCompetition || (!!activeCompetitionId && isLoadingParticipants);

  const inProgressCount = participants.filter(
    (participant) => participant.status === "in progress",
  ).length;
  const finishedCount = participants.filter(
    (participant) => participant.status === "finished",
  ).length;
  const bestTimeMs = participants.reduce<number | null>((best, participant) => {
    const total = getTotalDurationMs(participant);
    if (total === null) return best;
    return best === null || total < best ? total : best;
  }, null);

  return (
    <main className="flex-1 min-h-0 overflow-y-auto bg-[#F6F6F6]">
      <div className="h-full flex flex-col gap-4 px-12 py-16">
        <div className="flex flex-col gap-2 pb-8 shrink-0">
          <p className="font-manrope font-bold text-[40px] text-[#57595A] leading-none">
            Results Overview
          </p>
          <p className="text-lg text-[#57595A]">
            Performance metrics and athlete comparisons
          </p>
        </div>

        <Leaderboard
          participants={participants}
          isLoading={isLoading}
        />
      </div>

      <div className="px-12 pb-16">
        <div className="flex items-start gap-4">
          <StatCard
            label="Total Athletes"
            value={participants.length}
            icon={<Users size={20} className="text-[#57595A]" />}
            iconBg="bg-[#D2D3D3]"
          />
          <StatCard
            label="In Progress"
            value={inProgressCount}
            icon={<Zap size={20} className="text-[#2D2D2D]" />}
            iconBg="bg-[#FFFACE]"
          />
          <StatCard
            label="Finished"
            value={finishedCount}
            icon={<Zap size={20} className="text-[#558C80]" />}
            iconBg="bg-[rgba(93,154,141,0.25)]"
          />
          <StatCard
            label="Best Time"
            value={
              bestTimeMs !== null ? formatDuration(bestTimeMs) : "--:--:--"
            }
            icon={<Award size={20} className="text-[#2D2D2D]" />}
            iconBg="bg-[#FFFACE]"
          />
        </div>
      </div>
    </main>
  );
}
