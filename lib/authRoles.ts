// There are exactly two Firebase Auth accounts for this app: one admin (full control) and one
// shared "viewer" account (used by anyone who needs to see participant data or run live race
// tracking, without being able to add/delete participants or manage competitions). Both are
// hardcoded by UID, mirroring the same pattern firestore.rules already uses for the admin.
export const ADMIN_UID = "9uniAS5xkQZ8cv6yxO58P76hoZw2"
export const VIEWER_UID = "9jfRxIa1Fac6txvUZPRDIRv7tYG2"

export type AppRole = "admin" | "viewer" | null

export function getRole(uid: string | null | undefined): AppRole {
  if (!uid) return null
  if (uid === ADMIN_UID) return "admin"
  if (uid === VIEWER_UID) return "viewer"
  return null
}
