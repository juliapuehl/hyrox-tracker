import { Resend } from "resend"
import { NextResponse } from "next/server"
import { generateResultsPdf, type ParticipantForPdf } from "@/lib/generateResultsPdf"

const resend = new Resend(process.env.RESEND_API_KEY)

export async function POST(request: Request) {
  const { to, subject, body, participant } = await request.json() as {
    to: string
    subject: string
    body: string
    participant: ParticipantForPdf
  }

  if (!to || !subject || !body || !participant) {
    return NextResponse.json({ error: "Missing required fields." }, { status: 400 })
  }

  let pdfBuffer: Buffer
  try {
    pdfBuffer = await generateResultsPdf(participant)
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e)
    return NextResponse.json({ error: `Failed to generate PDF: ${message}` }, { status: 500 })
  }

  const { error } = await resend.emails.send({
    from: "Hyrox Tracker <noreply@hyrox-tracker.com>",
    to,
    subject,
    text: body,
    attachments: [
      {
        filename: `${participant.name.replace(/\s+/g, "_")}_hyrox_results.pdf`,
        content: pdfBuffer,
      },
    ],
  })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
