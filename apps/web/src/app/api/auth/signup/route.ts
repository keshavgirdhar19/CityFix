import { NextRequest, NextResponse } from 'next/server';
import { createDbUser } from '@/lib/authDb';
import { createCitizenToken, USER_COOKIE_NAME } from '@/lib/userAuth';

export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = (body.email || '').trim().toLowerCase();
    const username = (body.username || body.login_id || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!email || !email.includes('@')) {
      return NextResponse.json(
        { success: false, error: 'Please enter a valid email address.' },
        { status: 400 }
      );
    }
    if (!username || username.length < 3 || /\s/.test(username)) {
      return NextResponse.json(
        { success: false, error: 'Please enter a valid username (min 3 characters, no spaces).' },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return NextResponse.json(
        { success: false, error: 'Password must be at least 6 characters long.' },
        { status: 400 }
      );
    }

    const user = await createDbUser({
      email,
      username,
      password,
    });

    const token = createCitizenToken(user.id, user.email);
    const { password_hash: _, ...safeUser } = user;

    const response = NextResponse.json(
      {
        success: true,
        message: 'Account created cleanly! Welcome to CityFix.',
        user: safeUser,
      },
      { status: 201 }
    );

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
    const msg = err.message || 'Failed to register citizen account.';
    const status = msg.includes('already exists') ? 409 : 500;
    return NextResponse.json({ success: false, error: msg }, { status });
  }
}
