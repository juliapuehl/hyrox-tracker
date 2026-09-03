#!/usr/bin/env node
// Migrates the old flat `participants/{id}` docs (identity + one competition's race data mixed
// together) into the new schema: `participants/{personId}` (identity only) + one
// `competitionEntries/{personId}_{competitionId}` doc per person per competition.
//
// Requires a Firebase service-account key for this project (Firebase Console → Project Settings →
// Service Accounts → Generate new private key). Never commit it — point to it via:
//   GOOGLE_APPLICATION_CREDENTIALS=/path/to/key.json node scripts/migrate-to-competitions.mjs ...
//
// Usage:
//   node scripts/migrate-to-competitions.mjs                       # dry run (default) — writes nothing
//   node scripts/migrate-to-competitions.mjs --commit               # phase 1: copy old data into the new shape
//     [--competition-name "Hyrox Zurich 2026"] [--competition-date 2026-09-02]
//   node scripts/migrate-to-competitions.mjs --cleanup               # phase 2: delete old docs, only once verified
//
// Phase 1 is safe to re-run (idempotent) and touches nothing until you pass --commit. Phase 2 is
// destructive — only run it after verifying the migrated data in the Firebase console, and only
// deletes an old doc if it can confirm a matching competitionEntries doc exists.

import { initializeApp, applicationDefault } from "firebase-admin/app"
import { getFirestore, FieldValue, Timestamp } from "firebase-admin/firestore"
import { writeFileSync } from "node:fs"
import path from "node:path"

const args = process.argv.slice(2)
const isCommit = args.includes("--commit")
const isCleanup = args.includes("--cleanup")
const isDryRun = !isCommit && !isCleanup

function getFlagValue(flag) {
  const idx = args.indexOf(flag)
  return idx !== -1 ? args[idx + 1] : undefined
}

const competitionName = getFlagValue("--competition-name") ?? "Legacy Competition"
const competitionDateArg = getFlagValue("--competition-date")
const competitionDate = competitionDateArg ? new Date(competitionDateArg) : new Date()

initializeApp({ credential: applicationDefault() })
const db = getFirestore()

function normalizeEmail(email) {
  return (email ?? "").trim().toLowerCase()
}

async function runMigration() {
  const snapshot = await db.collection("participants").get()
  const oldDocs = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))

  console.log(`Found ${oldDocs.length} existing participant docs.`)

  const byEmail = new Map()
  const missingEmail = []
  for (const d of oldDocs) {
    const email = normalizeEmail(d.email)
    if (!email) {
      missingEmail.push(d)
      continue
    }
    if (!byEmail.has(email)) byEmail.set(email, [])
    byEmail.get(email).push(d)
  }

  const duplicates = [...byEmail.entries()].filter(([, docs]) => docs.length > 1)

  console.log(`Distinct emails: ${byEmail.size}`)
  if (missingEmail.length > 0) {
    console.log(`\n⚠ ${missingEmail.length} doc(s) with missing/blank email — cannot migrate:`)
    missingEmail.forEach((d) => console.log(`  - ${d.id} (name: ${d.name ?? "?"})`))
  }
  if (duplicates.length > 0) {
    console.log(`\n⚠ ${duplicates.length} email(s) shared by multiple old docs — must be resolved before --commit:`)
    duplicates.forEach(([email, docs]) => {
      console.log(`  - ${email}: ${docs.map((d) => d.id).join(", ")}`)
    })
  }

  if (isDryRun) {
    console.log(
      "\nDry run only — no writes made. Resolve any warnings above, then re-run with --commit."
    )
    return
  }

  if (missingEmail.length > 0 || duplicates.length > 0) {
    console.error(
      "\nRefusing to --commit: resolve the anomalies above first (fix the source doc's email, or delete a confirmed duplicate)."
    )
    process.exitCode = 1
    return
  }

  const backupPath = path.join(process.cwd(), "scripts", `migration-backup-${Date.now()}.json`)
  writeFileSync(backupPath, JSON.stringify(oldDocs, null, 2))
  console.log(`Backed up ${oldDocs.length} docs to ${backupPath} (gitignored, not committed)`)

  const competitionRef = await db.collection("competitions").add({
    name: competitionName,
    date: Timestamp.fromDate(competitionDate),
    createdAt: FieldValue.serverTimestamp(),
  })
  console.log(`Created legacy competition "${competitionName}" (${competitionRef.id})`)

  let identitiesCreated = 0
  let entriesCreated = 0
  let entriesSkipped = 0

  for (const [email, docs] of byEmail) {
    const oldDoc = docs[0]

    const existing = await db.collection("participants").where("emailLower", "==", email).limit(1).get()
    let personId
    if (!existing.empty) {
      personId = existing.docs[0].id
      await existing.docs[0].ref.set({ name: oldDoc.name, email: oldDoc.email, emailLower: email }, { merge: true })
    } else {
      const identityRef = await db.collection("participants").add({
        name: oldDoc.name,
        email: oldDoc.email,
        emailLower: email,
        createdAt: FieldValue.serverTimestamp(),
      })
      personId = identityRef.id
      identitiesCreated++
    }

    const entryId = `${personId}_${competitionRef.id}`
    const entryRef = db.collection("competitionEntries").doc(entryId)
    const entrySnap = await entryRef.get()
    if (entrySnap.exists && entrySnap.data()?._migratedFromParticipantId) {
      entriesSkipped++
      continue
    }

    await entryRef.set({
      personId,
      competitionId: competitionRef.id,
      competitionName,
      competitionDate: Timestamp.fromDate(competitionDate),
      name: oldDoc.name,
      email: oldDoc.email,
      startTime: oldDoc.startTime,
      status: oldDoc.status,
      ...(oldDoc.actualStartTime ? { actualStartTime: oldDoc.actualStartTime } : {}),
      ...(oldDoc.splits ? { splits: oldDoc.splits } : {}),
      _migratedFromParticipantId: oldDoc.id,
    })
    entriesCreated++
  }

  console.log(
    `\nDone. Identities created: ${identitiesCreated}, entries created: ${entriesCreated}, entries skipped (already migrated): ${entriesSkipped}`
  )
  console.log(
    "\nNext: verify the migrated data in the Firebase console, then set this competition active from the /competitions admin screen."
  )
  console.log("Once everything checks out, run with --cleanup to remove the old flat participant docs.")
}

async function runCleanup() {
  const snapshot = await db.collection("participants").get()
  // Old flat docs carry startTime/status; new identity-only docs never do — use that to tell them apart.
  const oldDocs = snapshot.docs.filter((doc) => {
    const data = doc.data()
    return data.startTime !== undefined && data.status !== undefined
  })

  console.log(`Found ${oldDocs.length} old flat participant docs still present.`)

  let deleted = 0
  let skipped = 0
  for (const oldDoc of oldDocs) {
    const migratedEntries = await db
      .collection("competitionEntries")
      .where("_migratedFromParticipantId", "==", oldDoc.id)
      .limit(1)
      .get()
    if (migratedEntries.empty) {
      console.log(`  ⚠ Skipping ${oldDoc.id} — no migrated competitionEntries doc found for it.`)
      skipped++
      continue
    }
    await oldDoc.ref.delete()
    deleted++
  }

  console.log(`\nDeleted ${deleted} old docs. Skipped ${skipped} (could not confirm migration).`)
  if (skipped > 0) console.log("Investigate the skipped docs above before re-running --cleanup.")
}

;(isCleanup ? runCleanup() : runMigration()).catch((err) => {
  console.error(err)
  process.exitCode = 1
})
