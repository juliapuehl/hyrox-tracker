"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { LogIn } from "lucide-react"
import { sendPasswordResetEmail, signInWithEmailAndPassword } from "firebase/auth"
import { auth } from "@/lib/firebase"

export default function LoginPage() {
  const router = useRouter()
  const [mode, setMode] = useState<"login" | "reset">("login")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [resetSent, setResetSent] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await signInWithEmailAndPassword(auth, email, password)
      router.push("/timeTracker")
    } catch {
      setError("Invalid email or password.")
    } finally {
      setSubmitting(false)
    }
  }

  async function handleReset(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await sendPasswordResetEmail(auth, email)
      setResetSent(true)
    } catch (err) {
      // Don't reveal whether the email is registered — only surface clearly
      // client-side mistakes (e.g. a malformed address).
      const code = err instanceof Object && "code" in err ? (err as { code: string }).code : undefined
      if (code === "auth/invalid-email") {
        setError("Enter a valid email address.")
      } else {
        setResetSent(true)
      }
    } finally {
      setSubmitting(false)
    }
  }

  function switchToReset() {
    setMode("reset")
    setError(null)
    setResetSent(false)
  }

  function switchToLogin() {
    setMode("login")
    setError(null)
    setResetSent(false)
  }

  return (
    <main className="flex-1 flex items-center justify-center px-12 py-8 bg-[#F6F6F6]">
      <div className="flex flex-col items-center gap-6 w-full max-w-sm">
          <div className="flex items-center justify-center size-16 rounded-full bg-[rgba(93,154,141,0.25)] border border-[#EAEAEA] shadow-sm">
            <LogIn size={24} className="text-[#558C80]" />
          </div>

          <p className="font-manrope font-semibold text-2xl text-center text-[#57595A]">
            {mode === "login" ? "Log in to your account" : "Reset your password"}
          </p>

          {mode === "login" ? (
            <form
              onSubmit={handleLogin}
              className="flex flex-col gap-4 w-full bg-white border border-[#D2D3D3] rounded-2xl px-8 py-8"
            >
              <label className="flex flex-col gap-1.5">
                <span className="font-manrope font-semibold text-xs uppercase text-[#8E9090]">Email</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="rounded-lg border border-[#D2D3D3] px-3 py-2 text-[#2D2D2D] focus:outline-none focus:border-[#FEEB35]"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-manrope font-semibold text-xs uppercase text-[#8E9090]">Password</span>
                  <button
                    type="button"
                    onClick={switchToReset}
                    className="font-manrope text-xs font-semibold text-[#2D2D2D] underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="rounded-lg border border-[#D2D3D3] px-3 py-2 text-[#2D2D2D] focus:outline-none focus:border-[#FEEB35]"
                />
              </label>

              {error && <p className="text-sm text-red-600">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-[#FEEB35] px-4 py-2 font-manrope font-semibold text-black disabled:opacity-40"
              >
                {submitting ? "Logging in..." : "Log In"}
              </button>
            </form>
          ) : (
            <form
              onSubmit={handleReset}
              className="flex flex-col gap-4 w-full bg-white border border-[#D2D3D3] rounded-2xl px-8 py-8"
            >
              <label className="flex flex-col gap-1.5">
                <span className="font-manrope font-semibold text-xs uppercase text-[#8E9090]">Email</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="rounded-lg border border-[#D2D3D3] px-3 py-2 text-[#2D2D2D] focus:outline-none focus:border-[#FEEB35]"
                />
              </label>

              {resetSent && (
                <p className="text-sm text-[#2E7566]">
                  If an account exists for that email, a reset link is on its way.
                </p>
              )}
              {error && <p className="text-sm text-red-600">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-[#FEEB35] px-4 py-2 font-manrope font-semibold text-black disabled:opacity-40"
              >
                {submitting ? "Sending..." : "Send reset link"}
              </button>

              <button
                type="button"
                onClick={switchToLogin}
                className="font-manrope text-sm font-semibold text-[#2D2D2D] underline"
              >
                Back to log in
              </button>
            </form>
          )}
      </div>
    </main>
  )
}
