"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { BarChart3, Calendar, Clock, LogIn, LogOut, Mail } from "lucide-react";
import { auth } from "@/lib/firebase";
import { useAuth } from "@/lib/auth-context";

function navLinkClass(active: boolean): string {
  return `flex items-center gap-0 md:gap-1.5 rounded-lg px-2.5 md:px-4 py-2 text-[12.8px] font-semibold whitespace-nowrap ${
    active ? "bg-[#FEEB35] text-black" : "bg-[#FFFACE] text-[#2D2D2D]"
  }`;
}

export default function Header() {
  const { user, isAdmin } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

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
              aria-label="Tracker"
              className={navLinkClass(pathname?.startsWith("/timeTracker") ?? false)}
            >
              <Clock size={18} />
              <span className="hidden md:inline">Tracker</span>
            </Link>
            <Link
              href="/resultsOverview"
              aria-label="Results Overview"
              className={navLinkClass(pathname?.startsWith("/resultsOverview") ?? false)}
            >
              <BarChart3 size={18} />
              <span className="hidden md:inline">Results Overview</span>
            </Link>
            <Link
              href="/emailEditor"
              aria-label="Email Editor"
              className={navLinkClass(pathname?.startsWith("/emailEditor") ?? false)}
            >
              <Mail size={18} />
              <span className="hidden md:inline">Email Editor</span>
            </Link>
            {isAdmin && (
              <Link
                href="/competitions"
                aria-label="Competitions"
                className={navLinkClass(pathname?.startsWith("/competitions") ?? false)}
              >
                <Calendar size={18} />
                <span className="hidden md:inline">Competitions</span>
              </Link>
            )}
          </nav>
        </div>
      </div>
      <div className="h-px w-full bg-[#D2D3D3]" />
    </header>
  );
}
