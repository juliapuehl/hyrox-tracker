import type { ReactNode } from "react"

type StatCardProps = {
  label: string
  value: string | number
  icon: ReactNode
  iconBg: string
}

export default function StatCard({ label, value, icon, iconBg }: StatCardProps) {
  return (
    <div className="flex flex-col gap-6 w-[311px] shrink-0 rounded-2xl border border-[#D2D3D3] px-8 py-6 shadow-[1px_1px_2px_0px_rgba(0,0,0,0.45)]">
      <div className="flex items-center justify-between w-full">
        <p className="font-manrope font-bold text-base uppercase text-[#8E9090]">{label}</p>
        <div className={`flex items-center justify-center p-1.5 rounded-md ${iconBg}`}>{icon}</div>
      </div>
      <p className="font-manrope font-extrabold text-[32px] text-[#2D2D2D]">{value}</p>
    </div>
  )
}
