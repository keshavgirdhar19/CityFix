import { NextRequest, NextResponse } from 'next/server';
import { apiClient } from '@cityfix/api-client';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const complaint = await apiClient.getComplaintById(params.id);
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
    const success = await apiClient.deleteComplaint(params.id);
    return NextResponse.json({
      success: true,
      message: 'Problem marked as fixed and removed from live map successfully.',
      id: params.id
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
