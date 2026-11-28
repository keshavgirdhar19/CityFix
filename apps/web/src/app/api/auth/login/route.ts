import { NextRequest, NextResponse } from 'next/server';
import { authenticateDbUser } from '@/lib/authDb';
import { createCitizenToken, USER_COOKIE_NAME } from '@/lib/userAuth';

export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const loginKey = (body.username || body.email || body.login_id || body.identifier || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!loginKey || !password) {
      return NextResponse.json(
        { success: false, error: 'Username / Email and password are required.' },
        { status: 400 }
      );
    }

    const user = await authenticateDbUser(loginKey, password);
    if (!user) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid username/email or password.',
        },
        { status: 401 }
      );
    }

    const token = createCitizenToken(user.id, user.email);
    const { password_hash: _, ...safeUser } = user;

    const response = NextResponse.json({
      success: true,
      message: 'Signed in cleanly via Auth Database.',
      user: safeUser,
    });

    response.cookies.set({
      name: USER_COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: req.nextUrl.protocol === 'https:',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60,
    });

    return response;
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || 'Authentication error.' },
      { status: 500 }
    );
  }
}
