import { NextRequest, NextResponse } from 'next/server';
import { findDbUserById } from '@/lib/serverDb';
import { getCitizenFromRequest } from '@/lib/userAuth';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const tokenInfo = getCitizenFromRequest(req);
  if (!tokenInfo?.uid) {
    return NextResponse.json({ authenticated: false, user: null });
  }

  const user = await findDbUserById(tokenInfo.uid);
  if (!user) {
    return NextResponse.json({ authenticated: false, user: null });
  }

  const { password_hash: _, ...safeUser } = user;
  return NextResponse.json({
    authenticated: true,
    user: safeUser,
  });
}
