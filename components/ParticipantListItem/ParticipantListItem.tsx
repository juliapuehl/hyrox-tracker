import { CheckCircle, User, Zap } from "lucide-react"
import type { ParticipantStatus } from "@/lib/types"

type ParticipantListItemProps = {
  name: string
  status: ParticipantStatus
  /** Visually calls out the next "not started" participant in the queue, or the one currently selected for tracking. */
  highlighted?: boolean
  /** When provided, replaces the status dot + status text with this string. */
  secondaryLabel?: string
  onClick?: () => void
}

export default function ParticipantListItem({ name, status, highlighted = false, secondaryLabel, onClick }: ParticipantListItemProps) {
  const isInProgress = status === "in progress"
  const isFinished = status === "finished"
  const isEmphasized = isInProgress || (status === "not started" && highlighted)

  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center justify-between gap-3 w-full rounded-2xl border px-6 py-3 text-left ${
        isFinished
          ? "border-[#2E7566] shadow-[2px_2px_4px_0px_rgba(0,0,0,0.55)]"
          : isEmphasized
            ? "border-[#FEEB35] shadow-[2px_2px_4px_0px_rgba(0,0,0,0.35)]"
            : "border-[#D2D3D3]"
      }`}
    >
      <div className="flex items-center gap-3">
        <div
          className={`flex items-center justify-center size-8 rounded-full ${
            isEmphasized ? "bg-[#FEEB35]" : "bg-[#D2D3D3]"
          }`}
        >
          {isInProgress ? <Zap size={20} /> : isFinished ? <CheckCircle size={20} /> : <User size={20} />}
        </div>
        <p className="font-manrope font-semibold text-base text-black uppercase">{name}</p>
      </div>

      {secondaryLabel !== undefined ? (
        <p className="font-manrope font-semibold text-xs whitespace-nowrap text-[#8E9090]">
          {secondaryLabel}
        </p>
      ) : (
        <div className="flex items-center gap-4">
          <span
            className={`size-3 rounded-full ${
              isFinished ? "bg-[#2E7566]" : isInProgress ? "bg-[#FEEB35]" : "bg-[#D2D3D3]"
            }`}
          />
          <p
            className={`font-manrope font-semibold text-xs whitespace-nowrap ${
              isFinished ? "text-[#2E7566]" : isInProgress ? "text-[#2D2D2D]" : "text-[#8E9090]"
            }`}
          >
            {status.toUpperCase()}
          </p>
        </div>
      )}
    </button>
  )
}
