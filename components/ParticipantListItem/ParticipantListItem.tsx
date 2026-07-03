import { CheckCircle, RefreshCw, Trash2, User, X, Zap } from "lucide-react"
import type { ParticipantStatus } from "@/lib/types"

type ParticipantListItemProps = {
  name: string
  status: ParticipantStatus
  /** Visually calls out the next "not started" participant in the queue, or the one currently selected for tracking. */
  highlighted?: boolean
  /** When provided, replaces the status dot + status text with this string. */
  secondaryLabel?: string
  onClick?: () => void
  /** Double-clicking the row swaps the name for delete/reset/exit icons. Only one item should be in this mode at a time. */
  isEditing?: boolean
  onEnterEditMode?: () => void
  onExitEditMode?: () => void
  /** Deleting a participant is admin-only; the icon is disabled (not hidden) when false. */
  canDelete?: boolean
  onDelete?: () => void
  onReset?: () => void
}

export default function ParticipantListItem({
  name,
  status,
  highlighted = false,
  secondaryLabel,
  onClick,
  isEditing = false,
  onEnterEditMode,
  onExitEditMode,
  canDelete = false,
  onDelete,
  onReset,
}: ParticipantListItemProps) {
  const isInProgress = status === "in progress"
  const isFinished = status === "finished"
  const isEmphasized = isInProgress || (status === "not started" && highlighted)

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => { if (!isEditing) onClick?.() }}
      onDoubleClick={() => onEnterEditMode?.()}
      onKeyDown={(e) => {
        if (isEditing) return
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault()
          onClick?.()
        }
      }}
      className={`flex items-center justify-between gap-3 w-full rounded-2xl border px-6 py-3 text-left cursor-pointer ${
        isFinished
          ? "border-[#2E7566] shadow-[2px_2px_4px_0px_rgba(0,0,0,0.55)]"
          : isEmphasized
            ? "border-[#FEEB35] shadow-[2px_2px_4px_0px_rgba(0,0,0,0.35)]"
            : "border-[#D2D3D3]"
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div
          className={`flex items-center justify-center size-8 rounded-full shrink-0 ${
            isEmphasized ? "bg-[#FEEB35]" : "bg-[#D2D3D3]"
          }`}
        >
          {isInProgress ? <Zap size={20} /> : isFinished ? <CheckCircle size={20} /> : <User size={20} />}
        </div>

        {isEditing ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Delete participant"
              disabled={!canDelete}
              onClick={(e) => { e.stopPropagation(); onDelete?.() }}
              className="flex items-center justify-center size-8 rounded-lg bg-[#F9E4E4] text-[#8E3B3B] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Trash2 size={16} />
            </button>
            <button
              type="button"
              aria-label="Reset participant"
              onClick={(e) => { e.stopPropagation(); onReset?.() }}
              className="flex items-center justify-center size-8 rounded-lg bg-[#F6F6F6] border border-[#D2D3D3] text-[#57595A]"
            >
              <RefreshCw size={16} />
            </button>
            <button
              type="button"
              aria-label="Exit editing mode"
              onClick={(e) => { e.stopPropagation(); onExitEditMode?.() }}
              className="flex items-center justify-center size-8 rounded-lg bg-[#F6F6F6] border border-[#D2D3D3] text-[#57595A]"
            >
              <X size={16} />
            </button>
          </div>
        ) : (
          <p className="font-manrope font-semibold text-base text-black uppercase truncate">{name}</p>
        )}
      </div>

      {secondaryLabel !== undefined ? (
        <p className="font-manrope font-semibold text-xs whitespace-nowrap text-[#8E9090]">
          {secondaryLabel}
        </p>
      ) : (
        <div className="flex items-center gap-4 shrink-0">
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
    </div>
  )
}
