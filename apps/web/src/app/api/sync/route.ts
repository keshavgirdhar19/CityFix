import { NextRequest, NextResponse } from 'next/server';
import { apiClient } from '@cityfix/api-client';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { items } = body;
    if (!Array.isArray(items)) {
      return NextResponse.json(
        { success: false, error: 'items array is required' },
        { status: 400 }
      );
    }

    const result = await apiClient.syncPendingQueue(items);
    return NextResponse.json({ success: true, ...result });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
