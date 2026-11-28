import { NextRequest, NextResponse } from 'next/server';
import { createDbComplaint, updateDbComplaintStatus, upvoteDbComplaint } from '@/lib/serverDb';

export const dynamic = 'force-dynamic';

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

    let synced = 0;
    let failed = 0;
    for (const item of items) {
      try {
        if (item.action === 'create') {
          await createDbComplaint(item.payload);
        } else if (item.action === 'update_status') {
          await updateDbComplaintStatus(
            item.payload.id,
            item.payload.status,
            item.payload.resolutionNotes,
            item.payload.resolutionImages
          );
        } else if (item.action === 'upvote') {
          await upvoteDbComplaint(item.payload.id);
        }
        synced++;
      } catch {
        failed++;
      }
    }

    return NextResponse.json({ success: true, synced, failed });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
