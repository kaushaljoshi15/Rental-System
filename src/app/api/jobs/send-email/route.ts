import { Receiver } from '@upstash/qstash';
import { NextRequest, NextResponse } from 'next/server';
import { sendVerificationEmailReal, sendPasswordResetEmailReal } from '@/lib/mail';

const receiver = process.env.QSTASH_CURRENT_SIGNING_KEY?.trim()
  ? new Receiver({
      currentSigningKey: process.env.QSTASH_CURRENT_SIGNING_KEY,
      nextSigningKey: process.env.QSTASH_NEXT_SIGNING_KEY || '',
    })
  : null;

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    
    // Validate secure QStash signature in production
    if (!receiver) return NextResponse.json({ error: "Worker unavailable" }, { status: 503 })
    if (receiver) {
      const signature = req.headers.get('upstash-signature') || '';
      const isValid = await receiver.verify({
        body: rawBody,
        signature: signature,
      });
      if (!isValid) {
        return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
      }
    }

    const payload = JSON.parse(rawBody);
    const { type, email, token, name, role } = payload;


    if (type === 'VERIFICATION') {
      const success = await sendVerificationEmailReal(email, token, name || 'User', role || 'CUSTOMER');
      return NextResponse.json({ success }, { status: success ? 200 : 503 });
    } else if (type === 'RESET_PASSWORD') {
      const success = await sendPasswordResetEmailReal(email, token);
      return NextResponse.json({ success }, { status: success ? 200 : 503 });
    }

    return NextResponse.json({ error: "Unknown job type" }, { status: 400 });
  } catch {
    console.error("QStash Webhook Worker Error:")
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
