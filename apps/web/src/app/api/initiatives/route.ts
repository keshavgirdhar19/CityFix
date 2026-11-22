import { NextRequest, NextResponse } from 'next/server';
import { apiClient } from '@cityfix/api-client';

export async function GET() {
  try {
    const initiatives = await apiClient.getInitiatives();
    return NextResponse.json({ success: true, data: initiatives });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { initiativeId } = body;
    if (!initiativeId) {
      return NextResponse.json({ success: false, error: 'initiativeId required' }, { status: 400 });
    }
    const registered = await apiClient.registerForInitiative(initiativeId);
    return NextResponse.json({ success: registered });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
