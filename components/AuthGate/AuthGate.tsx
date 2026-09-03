"use client"

import { useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"

const LOGIN_PATH = "/timeTracker/login"

/** Redirects anyone not signed in (admin or the shared viewer account) to the login page. */
export default function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  const pathname = usePathname()
  const router = useRouter()
  const isLoginPage = pathname === LOGIN_PATH

  useEffect(() => {
    if (loading || isLoginPage || user) return
    router.replace(LOGIN_PATH)
  }, [loading, isLoginPage, user, router])

  if (isLoginPage) return <>{children}</>
  if (loading || !user) return null
  return <>{children}</>
}
