import PDFDocument from "pdfkit"
import { HYROX_EXERCISE_LABEL, HYROX_EXERCISE_DISTANCE, HYROX_EXERCISE_ORDER } from "@/lib/hyroxExercises"
import type { HyroxExercises } from "@/lib/types"
import { formatDuration } from "@/lib/formatDuration"

// Dates arrive as ISO strings when serialized over the network
export type ParticipantForPdf = {
  name: string
  email: string
  actualStartTime?: string
  splits?: Partial<Record<HyroxExercises, string>>
}

export function generateResultsPdf(participant: ParticipantForPdf): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: "A4" })
    const chunks: Buffer[] = []

    doc.on("data", (chunk) => chunks.push(chunk))
    doc.on("end", () => resolve(Buffer.concat(chunks)))
    doc.on("error", reject)

    const accentColor = "#558C80"
    const lightGray = "#8E9090"
    const darkText = "#2D2D2D"

    // Header
    doc.fontSize(22).fillColor(darkText).text("HYROX RACE RESULTS", { align: "center" })
    doc.moveDown(0.3)
    doc.fontSize(11).fillColor(lightGray).text(participant.name, { align: "center" })
    doc.fontSize(10).text(participant.email, { align: "center" })
    doc.moveDown(1)

    // Divider
    doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor(accentColor).lineWidth(1.5).stroke()
    doc.moveDown(1)

    // Split times table
    const startDate = participant.actualStartTime ? new Date(participant.actualStartTime) : null
    let totalMs = 0

    HYROX_EXERCISE_ORDER.forEach((exercise, index) => {
      const completedAt = participant.splits?.[exercise]
        ? new Date(participant.splits[exercise]!)
        : null
      const prevKey = index > 0 ? HYROX_EXERCISE_ORDER[index - 1] : null
      const startedAt = index === 0
        ? startDate
        : prevKey && participant.splits?.[prevKey]
          ? new Date(participant.splits[prevKey]!)
          : null

      const durationMs =
        completedAt && startedAt ? completedAt.getTime() - startedAt.getTime() : null

      if (durationMs !== null) totalMs += durationMs

      const isRun = exercise.startsWith("Run")
      const label = isRun
        ? `Run ${Math.ceil((index + 1) / 2)}`
        : HYROX_EXERCISE_LABEL[exercise]
      const distance = HYROX_EXERCISE_DISTANCE[exercise]
      const duration = durationMs !== null ? formatDuration(durationMs) : "—"

      const rowY = doc.y
      doc.fontSize(10).fillColor(isRun ? lightGray : darkText).text(label, 50, rowY, { width: 200 })
      doc.fillColor(lightGray).text(distance, 250, rowY, { width: 150 })
      doc.fillColor(accentColor).text(duration, 400, rowY, { width: 145, align: "right" })
      doc.moveDown(0.55)
    })

    // Total
    doc.moveDown(0.5)
    doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor(accentColor).lineWidth(1).stroke()
    doc.moveDown(0.7)

    const totalY = doc.y
    doc.fontSize(12).fillColor(darkText).font("Helvetica-Bold").text("Total Time", 50, totalY, { width: 350 })
    doc
      .fillColor(accentColor)
      .text(totalMs > 0 ? formatDuration(totalMs) : "—", 50, totalY, { width: 495, align: "right" })

    doc.end()
  })
}
