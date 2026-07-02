import { Resend } from "resend";
import { NextResponse } from "next/server";

const resend = new Resend(process.env.RESEND_API_KEY);

type RecipientPayload = {
  name: string;
  email: string;
  startTime: string;
};

function interpolate(template: string, participant: RecipientPayload): string {
  return template
    .replace(/\{\{name\}\}/g, participant.name)
    .replace(/\{\{startTime\}\}/g, participant.startTime);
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
    const { error } = await resend.emails.send({
      from: "Uetligym <welcome@uetligym.ch>",
      to: participant.email,
      subject: interpolate(subject, participant),
      text: interpolate(body, participant),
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
