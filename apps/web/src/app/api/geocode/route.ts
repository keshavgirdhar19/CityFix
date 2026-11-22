import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

interface NominatimItem {
  place_id: number;
  name?: string;
  display_name: string;
  lat: string;
  lon: string;
  type?: string;
  class?: string;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q')?.trim();

  if (!q || q.length < 2) {
    return NextResponse.json([]);
  }

  try {
    // 1. Primary: OpenStreetMap Nominatim Global Geocoding (Free, Zero API Key)
    const nominatimUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
      q
    )}&format=json&addressdetails=1&limit=8`;

    const res = await fetch(nominatimUrl, {
      headers: {
        'User-Agent': 'CityFix-Civic-Platform/1.0 (Worldwide Safe Navigation)',
        'Accept-Language': 'en',
      },
      next: { revalidate: 3600 },
    });

    if (res.ok) {
      const data: NominatimItem[] = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        const results = data.map((item, index) => {
          const parts = item.display_name.split(',');
          const mainName = item.name || parts[0]?.trim() || q;
          const address = parts.slice(1).join(',').trim();

          let icon = '📍';
          const type = (item.type || item.class || '').toLowerCase();
          if (type.includes('attraction') || type.includes('monument') || type.includes('museum')) icon = '🏛️';
          else if (type.includes('station') || type.includes('aerodrome') || type.includes('airport')) icon = '✈️';
          else if (type.includes('hospital')) icon = '🏥';
          else if (type.includes('mall') || type.includes('shop')) icon = '🛍️';
          else if (type.includes('park') || type.includes('garden')) icon = '🌳';
          else if (type.includes('city') || type.includes('town')) icon = '🏙️';

          return {
            id: `nom_${item.place_id || index}`,
            name: mainName,
            address: address || item.display_name,
            lat: parseFloat(item.lat),
            lng: parseFloat(item.lon),
            category: item.type || 'place',
            icon,
          };
        });

        return NextResponse.json(results);
      }
    }
  } catch (err) {
    console.warn('Nominatim lookup error, trying Photon fallback:', err);
  }

  // 2. Secondary High-Speed Fallback: Photon (by Komoot, OSM-powered)
  try {
    const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=8`;
    const pRes = await fetch(photonUrl, {
      headers: {
        'User-Agent': 'CityFix-Civic-Platform/1.0',
      },
    });

    if (pRes.ok) {
      const pData = await pRes.json();
      if (pData?.features && Array.isArray(pData.features)) {
        const results = pData.features.map((feat: any, idx: number) => {
          const props = feat.properties || {};
          const coords = feat.geometry?.coordinates || [0, 0];
          const name = props.name || q;
          const details = [props.street, props.city, props.state, props.country]
            .filter(Boolean)
            .join(', ');

          return {
            id: `pho_${props.osm_id || idx}`,
            name,
            address: details || name,
            lat: coords[1],
            lng: coords[0],
            category: props.type || 'place',
            icon: '🌍',
          };
        });

        return NextResponse.json(results);
      }
    }
  } catch (pErr) {
    console.error('Photon lookup failed:', pErr);
  }

  return NextResponse.json([]);
}
