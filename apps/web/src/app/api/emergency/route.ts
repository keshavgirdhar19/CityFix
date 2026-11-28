import { NextRequest, NextResponse } from 'next/server';
import { queryOverpassEmergencyServices, EmergencyCategory } from '@cityfix/shared';

export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const latParam = searchParams.get('lat');
    const lngParam = searchParams.get('lng');
    const lat = latParam ? parseFloat(latParam) : NaN;
    const lng = lngParam ? parseFloat(lngParam) : NaN;
    const type = (searchParams.get('type') || 'all') as EmergencyCategory | 'all';

    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      return NextResponse.json(
        { success: false, error: 'Valid lat and lng coordinates are required.' },
        { status: 400 }
      );
    }

    let list = await queryOverpassEmergencyServices(lat, lng, 12000);
    if (type !== 'all') {
      list = list.filter(item => item.category === type);
    }

    return NextResponse.json(
      { success: true, count: list.length, data: list },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}
