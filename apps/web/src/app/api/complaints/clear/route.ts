import { NextResponse } from 'next/server';
import { clearAllDbComplaints } from '@/lib/serverDb';

export const dynamic = 'force-dynamic';

export async function POST() {
  try {
    await clearAllDbComplaints();
    return NextResponse.json({
      success: true,
      message: 'All complaints cleared from persistent database.',
      count: 0,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
