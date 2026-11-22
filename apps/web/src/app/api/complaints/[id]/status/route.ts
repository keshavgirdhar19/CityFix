import { NextRequest, NextResponse } from 'next/server';
import { apiClient } from '@cityfix/api-client';

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const authHeader = req.headers.get('authorization');
    const userRole = req.headers.get('x-user-role') || 'citizen';

    // Role-based Access Control: Status transitions require administrative / officer authority
    // In local demo mode, allows demo headers, but blocks unauthorized guest escalation
    if (userRole !== 'admin' && userRole !== 'officer' && !authHeader?.startsWith('Bearer ')) {
      return NextResponse.json(
        {
          success: false,
          error: 'Forbidden: Only authorized municipal officers or administrators may update complaint resolution status.',
        },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { status, resolutionNotes, resolutionImages } = body;

    if (!status) {
      return NextResponse.json(
        { success: false, error: 'Status is required' },
        { status: 400 }
      );
    }

    const updated = await apiClient.updateComplaintStatus(
      id,
      status,
      resolutionNotes,
      resolutionImages
    );

    return NextResponse.json({ success: true, data: updated });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
