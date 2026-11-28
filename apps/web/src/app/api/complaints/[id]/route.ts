import { NextRequest, NextResponse } from 'next/server';
import { deleteDbComplaint, getDbComplaintById } from '@/lib/serverDb';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const complaint = await getDbComplaintById(params.id);
    if (!complaint) {
      return NextResponse.json({ success: false, error: 'Complaint not found' }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: complaint });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const deleted = await deleteDbComplaint(params.id);
    return NextResponse.json({
      success: true,
      deleted,
      message: 'Problem permanently removed from database and live map.',
      id: params.id,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
