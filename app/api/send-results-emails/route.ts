import { Resend } from "resend";
import { NextResponse } from "next/server";
import { generateResultsPdf, type ParticipantForPdf } from "@/lib/generateResultsPdf";

const resend = new Resend(process.env.RESEND_API_KEY);

type RecipientPayload = {
  name: string;
  email: string;
  totalTime: string;
  splits: string;
  actualStartTime?: ParticipantForPdf["actualStartTime"];
  pdfSplits?: ParticipantForPdf["splits"];
};

function interpolate(template: string, participant: RecipientPayload): string {
  return template
    .replace(/\{\{name\}\}/g, participant.name)
    .replace(/\{\{totalTime\}\}/g, participant.totalTime)
    .replace(/\{\{splits\}\}/g, participant.splits);
}

export async function POST(request: Request) {
  const { subject, body, participants } = (await request.json()) as {
    subject: string;
    body: string;
    participants: RecipientPayload[];
  };

  if (
    !subject ||
    !body ||
    !Array.isArray(participants) ||
    participants.length === 0
  ) {
    return NextResponse.json(
      { error: "Missing required fields." },
      { status: 400 },
    );
  }

  const errors: { email: string; error: string }[] = [];

  for (const participant of participants) {
    let pdfBuffer: Buffer;
    try {
      pdfBuffer = await generateResultsPdf({
        name: participant.name,
        email: participant.email,
        actualStartTime: participant.actualStartTime,
        splits: participant.pdfSplits,
      });
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      errors.push({ email: participant.email, error: `Failed to generate PDF: ${message}` });
      continue;
    }

    const { error } = await resend.emails.send({
      from: "Uetligym <welcome@uetligym.ch>",
      to: participant.email,
      subject: interpolate(subject, participant),
      text: interpolate(body, participant),
      attachments: [
        {
          filename: `${participant.name.replace(/\s+/g, "_")}_hyrox_results.pdf`,
          content: pdfBuffer,
        },
      ],
    });

    if (error) {
      errors.push({ email: participant.email, error: error.message });
    }
  }

  if (errors.length === participants.length) {
    return NextResponse.json(
      { error: "All emails failed to send.", errors },
      { status: 500 },
    );
  }

  return NextResponse.json({
    success: true,
    sent: participants.length - errors.length,
    failed: errors.length,
    errors: errors.length > 0 ? errors : undefined,
  });
}
