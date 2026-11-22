import { NextRequest, NextResponse } from 'next/server';
import { apiClient } from '@cityfix/api-client';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get('category') || undefined;
    const severity = searchParams.get('severity') || undefined;
    const status = searchParams.get('status') || undefined;
    const ward = searchParams.get('ward') || undefined;
    const searchQuery = searchParams.get('q') || undefined;

    const complaints = await apiClient.getComplaints({
      category: category as any,
      severity: severity as any,
      status: status as any,
      ward: ward as any,
      searchQuery,
    });

    return NextResponse.json({ success: true, count: complaints.length, data: complaints });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (!body.title || !body.category) {
      return NextResponse.json(
        { success: false, error: 'Title and category are required' },
        { status: 400 }
      );
    }

    const created = await apiClient.createComplaint(body);
    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
