import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

/**
 * Resolves approximate live coordinates for the requester using Vercel Edge geo headers
 * (`x-vercel-ip-latitude` / `x-vercel-ip-longitude`), falling back to `ipwho.is` during local dev.
 */
export async function GET(req: NextRequest) {
  const latHdr = req.headers.get('x-vercel-ip-latitude');
  const lngHdr = req.headers.get('x-vercel-ip-longitude');
  const cityHdr = req.headers.get('x-vercel-ip-city');
  const regionHdr = req.headers.get('x-vercel-ip-country-region');
  const countryHdr = req.headers.get('x-vercel-ip-country');

  if (latHdr && lngHdr) {
    const lat = parseFloat(latHdr);
    const lng = parseFloat(lngHdr);
    if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
      const safeDecode = (s: string | null) => {
        if (!s) return '';
        try {
          return decodeURIComponent(s);
        } catch {
          return s;
        }
      };
      const label =
        [safeDecode(cityHdr), safeDecode(regionHdr), safeDecode(countryHdr)]
          .filter(Boolean)
          .join(', ') || 'Live Network Location';

      return NextResponse.json(
        { success: true, lat, lng, label, source: 'vercel-edge' },
        { headers: { 'Cache-Control': 'no-store, max-age=0' } }
      );
    }
  }

  try {
    const fwd = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
    const isPrivate =
      !fwd ||
      fwd === '127.0.0.1' ||
      fwd === '::1' ||
      fwd.startsWith('10.') ||
      fwd.startsWith('192.168.') ||
      fwd.startsWith('172.');
    const ipUrl = isPrivate ? 'https://ipwho.is/' : `https://ipwho.is/${encodeURIComponent(fwd)}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(ipUrl, { signal: controller.signal, cache: 'no-store' });
    clearTimeout(timer);

    if (res.ok) {
      const json = await res.json();
      if (json?.success && typeof json.latitude === 'number' && typeof json.longitude === 'number') {
        const label =
          [json.city, json.region, json.country].filter(Boolean).join(', ') ||
          'Live Network Location';
        return NextResponse.json(
          { success: true, lat: json.latitude, lng: json.longitude, label, source: 'ipwhois' },
          { headers: { 'Cache-Control': 'no-store, max-age=0' } }
        );
      }
    }
  } catch {}

  return NextResponse.json(
    { success: false, error: 'Live IP geolocation unavailable on this request.' },
    { status: 200, headers: { 'Cache-Control': 'no-store, max-age=0' } }
  );
}
