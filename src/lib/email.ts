type Email = { to: string | string[]; subject: string; text: string; html?: string };

/** Sends through Resend in production; logs to the console everywhere else. */
export async function sendEmail({ to, subject, text, html }: Email): Promise<void> {
  if (process.env.NODE_ENV !== 'production') {
    // eslint-disable-next-line no-console
    console.log(`\n── DEV EMAIL ──\nTo: ${to}\nSubject: ${subject}\n\n${text}\n───────────────\n`);
    return;
  }

  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) {
    throw new Error('Resend not configured');
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to, subject, text, html }),
  });

  if (!res.ok) throw new Error(`Failed to send email: ${res.status} ${await res.text()}`);
}
