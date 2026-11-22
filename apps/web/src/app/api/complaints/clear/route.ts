import { NextRequest, NextResponse } from 'next/server';
import { apiClient } from '@cityfix/api-client';

export async function POST(req: NextRequest) {
  try {
    apiClient.clearAllComplaints();
    return NextResponse.json({
      success: true,
      message: 'All demo complaints cleared successfully. Ready for clean production deployment.',
      count: 0
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
