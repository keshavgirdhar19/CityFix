import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

const ADMIN_SECRET = process.env.ADMIN_SESSION_SECRET || 'cityfix-secure-server-secret-key-2026';

function verifyAdminToken(token: string): { valid: boolean; user?: any } {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return { valid: false };

    const [encodedPayload, signature] = parts;
    const expectedSignature = crypto.createHmac('sha256', ADMIN_SECRET).update(encodedPayload).digest('hex');

    if (signature !== expectedSignature) return { valid: false };

    const payloadStr = Buffer.from(encodedPayload, 'base64').toString('utf-8');
    const payload = JSON.parse(payloadStr);

    if (Date.now() > payload.exp) return { valid: false };
    if (payload.role !== 'admin') return { valid: false };

    return { valid: true, user: payload };
  } catch {
    return { valid: false };
  }
}

export async function GET(request: NextRequest) {
  const sessionCookie = request.cookies.get('cityfix_admin_session')?.value;

  if (!sessionCookie) {
    return NextResponse.json(
      { authenticated: false, message: 'No administrator session cookie found' },
      { status: 401 }
    );
  }

  const { valid, user } = verifyAdminToken(sessionCookie);

  if (!valid) {
    return NextResponse.json(
      { authenticated: false, message: 'Administrator session expired or invalid' },
      { status: 401 }
    );
  }

  return NextResponse.json({
    authenticated: true,
    role: 'admin',
    user: {
      username: user.user,
      title: 'Chief Municipal Commissioner',
    },
  });
}
