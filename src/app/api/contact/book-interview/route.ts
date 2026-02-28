import { NextResponse } from 'next/server';
import { readCMS } from '@/lib/cms';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name, email, message } = body as {
      name: string;
      email: string;
      message: string;
    };

    if (!name || !email || !message) {
      return NextResponse.json(
        { error: 'Missing fields' },
        { status: 400 },
      );
    }

    const cms = await readCMS();
    const target = cms.contact.interviewEmail || cms.contact.email;

    console.log('[INTERVIEW_REQUEST]', {
      to: target,
      from: email,
      name,
      message,
    });

    // NOTE: To actually send email, plug in your SMTP provider or service here
    // (e.g. Nodemailer, Resend, Mailgun...). For now we just log the request.

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[BOOK_INTERVIEW_ERROR]', error);
    return NextResponse.json(
      { error: 'Failed to send interview request' },
      { status: 500 },
    );
  }
}

