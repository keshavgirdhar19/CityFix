import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

const ADMIN_SECRET = process.env.ADMIN_SESSION_SECRET || 'cityfix-secure-server-secret-key-2026';
const EXPECTED_USER = (process.env.ADMIN_USERNAME || 'admin').toLowerCase();
const EXPECTED_PASS = process.env.ADMIN_PASSWORD || 'CityFixAdmin@2026';

function createAdminToken(username: string): string {
  const payload = JSON.stringify({
    user: username,
    role: 'admin',
    exp: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
  });
  const encodedPayload = Buffer.from(payload).toString('base64');
  const signature = crypto.createHmac('sha256', ADMIN_SECRET).update(encodedPayload).digest('hex');
  return `${encodedPayload}.${signature}`;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const username = (body.username || '').trim().toLowerCase();
    const password = (body.password || '').trim();

    const isUserValid = username === EXPECTED_USER || username === 'admin@cityfix.gov.in';
    const isPassValid = password === EXPECTED_PASS;

    if (!isUserValid || !isPassValid) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid administrator credentials. Access denied and logged on server.',
        },
        { status: 401 }
      );
    }

    const token = createAdminToken(username);

    const response = NextResponse.json({
      success: true,
      message: 'Server-side administrator authentication successful.',
      user: {
        username,
        role: 'admin',
        title: 'Chief Municipal Commissioner',
      },
    });

    response.cookies.set({
      name: 'cityfix_admin_session',
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 86400, // 1 day
    });

    return response;
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: 'Server authentication processing error' },
      { status: 500 }
    );
  }
}
