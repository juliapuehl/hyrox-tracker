"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { BarChart3, Calendar, Clock, LogIn, LogOut, Mail } from "lucide-react";
import { auth } from "@/lib/firebase";
import { useAuth } from "@/lib/auth-context";

export default function Header() {
  const { user } = useAuth();
  const router = useRouter();

  async function handleLogout() {
    await signOut(auth);
    router.push("/timeTracker/login");
  }

  return (
    <header className="w-full bg-[#E9E9E9]">
      <div className="grid grid-cols-3 items-center px-6 pt-3 pb-2">
        <div className="flex items-center">
          <div className="flex bg-black px-2 py-0.5">
            <Image src="/hyrox-logo.png" alt="Hyrox" width={80} height={46} />
          </div>
        </div>
        <div className="flex flex-col items-center gap-4">
          <Image
            src="/uetli_logo_dark.png"
            alt="Uetligym"
            width={100}
            height={32}
          />
          <p className="font-manrope font-extrabold text-xl text-[#2D2D2D]">
            HYROX TRACKER
          </p>
        </div>
        <div className="flex flex-col items-end gap-4">
          {user ? (
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Log out"
              className="flex items-center justify-center size-8 rounded-full bg-[#D2D3D3]"
            >
              <LogOut size={20} />
            </button>
          ) : (
            <Link
              href="/timeTracker/login"
              aria-label="Log in"
              className="flex items-center justify-center size-8 rounded-full bg-[#D2D3D3]"
            >
              <LogIn size={20} />
            </Link>
          )}
          <nav className="flex items-center gap-2">
            <Link
              href="/timeTracker"
              className="flex items-center gap-1.5 rounded-lg bg-[#FEEB35] px-4 py-2 text-[12.8px] font-semibold text-black"
            >
              <Clock size={18} />
              Tracker
            </Link>
            <Link
              href="/resultsOverview"
              className="flex items-center gap-1.5 rounded-lg bg-[#FFFACE] px-4 py-2 text-[12.8px] font-semibold text-[#2D2D2D] whitespace-nowrap"
            >
              <BarChart3 size={18} />
              Results Overview
            </Link>
            <Link
              href="/emailEditor"
              className="flex items-center gap-1.5 rounded-lg bg-[#FFFACE] px-4 py-2 text-[12.8px] font-semibold text-[#2D2D2D] whitespace-nowrap"
            >
              <Mail size={18} />
              Email Editor
            </Link>
            {user && (
              <Link
                href="/competitions"
                className="flex items-center gap-1.5 rounded-lg bg-[#FFFACE] px-4 py-2 text-[12.8px] font-semibold text-[#2D2D2D] whitespace-nowrap"
              >
                <Calendar size={18} />
                Competitions
              </Link>
            )}
          </nav>
        </div>
      </div>
      <div className="h-px w-full bg-[#D2D3D3]" />
    </header>
  );
}
