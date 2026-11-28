import { NextResponse } from 'next/server';
import { USER_COOKIE_NAME } from '@/lib/userAuth';

export async function POST() {
  const response = NextResponse.json({ success: true });
  response.cookies.set({
    name: USER_COOKIE_NAME,
    value: '',
    httpOnly: true,
    path: '/',
    maxAge: 0,
  });
  return response;
}
