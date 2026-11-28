import { NextResponse } from 'next/server';
import { getDbAnalytics } from '@/lib/serverDb';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const analytics = await getDbAnalytics();
    return NextResponse.json(
      { success: true, data: analytics },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
