import { NextResponse } from 'next/server';
import { apiClient } from '@cityfix/api-client';

export async function GET() {
  try {
    const analytics = await apiClient.getAnalytics();
    return NextResponse.json({ success: true, data: analytics });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
