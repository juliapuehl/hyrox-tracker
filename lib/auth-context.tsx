"use client"

import { createContext, useContext, useEffect, useState } from "react"
import { onAuthStateChanged, type User } from "firebase/auth"
import { auth } from "@/lib/firebase"
import { getRole, type AppRole } from "@/lib/authRoles"

type AuthContextValue = {
  user: User | null
  loading: boolean
  role: AppRole
  isAdmin: boolean
}

const AuthContext = createContext<AuthContextValue>({ user: null, loading: true, role: null, isAdmin: false })

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    return onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser)
      setLoading(false)
    })
  }, [])

  const role = getRole(user?.uid)

  return (
    <AuthContext.Provider value={{ user, loading, role, isAdmin: role === "admin" }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
