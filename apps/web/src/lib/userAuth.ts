import crypto from 'crypto';
import { NextRequest } from 'next/server';

const USER_SECRET =
  process.env.USER_SESSION_SECRET ||
  process.env.ADMIN_SESSION_SECRET ||
  'cityfix-citizen-session-secret-2026';

export const USER_COOKIE_NAME = 'cityfix_user_session';

export function createCitizenToken(userId: string, email: string): string {
  const payload = JSON.stringify({
    uid: userId,
    email,
    role: 'citizen',
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000, // 7 days
  });
  const encoded = Buffer.from(payload).toString('base64');
  const sig = crypto
    .createHmac('sha256', USER_SECRET)
    .update(encoded)
    .digest('hex');
  return `${encoded}.${sig}`;
}

export function verifyCitizenToken(token: string): {
  valid: boolean;
  uid?: string;
  email?: string;
} {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return { valid: false };
    const [encoded, sig] = parts;
    const expected = crypto
      .createHmac('sha256', USER_SECRET)
      .update(encoded)
      .digest('hex');
    if (sig !== expected) return { valid: false };
    const payload = JSON.parse(Buffer.from(encoded, 'base64').toString('utf-8'));
    if (!payload?.uid || Date.now() > payload.exp) return { valid: false };
    return { valid: true, uid: payload.uid, email: payload.email };
  } catch {
    return { valid: false };
  }
}

export function getCitizenFromRequest(req: NextRequest) {
  const token = req.cookies.get(USER_COOKIE_NAME)?.value;
  if (!token) return null;
  const res = verifyCitizenToken(token);
  return res.valid ? res : null;
}
