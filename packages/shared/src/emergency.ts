export type EmergencyCategory =
  | 'hospital'
  | 'police'
  | 'fire_station'
  | 'pharmacy';

export interface EmergencyServicePOI {
  id: string;
  name: string;
  category: EmergencyCategory;
  icon: string;
  lat: number;
  lng: number;
  distanceKm: number;
  address: string;
  phone?: string;
  open24x7?: boolean;
}

export const EMERGENCY_CATEGORY_META: Record<
  EmergencyCategory,
  { label: string; icon: string; color: string; hotline: string }
> = {
  hospital: {
    label: 'Hospital & Trauma',
    icon: '🏥',
    color: '#ef4444',
    hotline: '102 / 108',
  },
  police: {
    label: 'Police Station',
    icon: '🚓',
    color: '#2563eb',
    hotline: '112 / 100',
  },
  fire_station: {
    label: 'Fire Station',
    icon: '🚒',
    color: '#ea580c',
    hotline: '101',
  },
  pharmacy: {
    label: 'Medical / Pharmacy',
    icon: '💊',
    color: '#10b981',
    hotline: '108',
  },
};

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

function mapOsmAmenityCategory(amenity: string): EmergencyCategory {
  if (amenity === 'police') return 'police';
  if (amenity === 'fire_station') return 'fire_station';
  if (amenity === 'pharmacy') return 'pharmacy';
  return 'hospital';
}

function addEmergencyItem(
  bucket: EmergencyServicePOI[],
  seenKeys: Set<string>,
  refLat: number,
  refLng: number,
  item: Omit<EmergencyServicePOI, 'distanceKm'>,
  maxKm: number = 60
) {
  const dist = haversineDistanceKm(refLat, refLng, item.lat, item.lng);
  if (dist > maxKm) return;

  const key = `${item.category}_${item.name.toLowerCase()}_${item.lat.toFixed(3)}_${item.lng.toFixed(3)}`;
  if (seenKeys.has(key)) return;
  seenKeys.add(key);

  bucket.push({ ...item, distanceKm: dist });
}

async function queryPhotonNearbyCategory(
  lat: number,
  lng: number,
  queryWord: string,
  osmTagValue: string,
  category: EmergencyCategory,
  deltaDeg: number = 0.18
): Promise<Omit<EmergencyServicePOI, 'distanceKm'>[]> {
  try {
    const minLon = (lng - deltaDeg).toFixed(4);
    const minLat = (lat - deltaDeg).toFixed(4);
    const maxLon = (lng + deltaDeg).toFixed(4);
    const maxLat = (lat + deltaDeg).toFixed(4);
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(queryWord)}&osm_tag=amenity:${encodeURIComponent(
      osmTagValue
    )}&lat=${lat}&lon=${lng}&bbox=${minLon},${minLat},${maxLon},${maxLat}&limit=8`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(url, {
      headers: { 'User-Agent': 'CityFix-EmergencyRouter/2.0' },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return [];

    const json = await res.json();
    const features: any[] = Array.isArray(json?.features) ? json.features : [];
    const meta = EMERGENCY_CATEGORY_META[category];

    return features
      .map(f => {
        const coords = f?.geometry?.coordinates;
        if (!Array.isArray(coords) || coords.length < 2) return null;
        const pLng = Number(coords[0]);
        const pLat = Number(coords[1]);
        if (Number.isNaN(pLat) || Number.isNaN(pLng)) return null;

        const props = f.properties || {};
        const name = props.name || meta.label;
        const addrParts = [props.street, props.locality, props.district, props.city, props.state].filter(Boolean);
        return {
          id: `photon_${props.osm_type || 'N'}_${props.osm_id || `${pLat}_${pLng}`}`,
          name,
          category,
          icon: meta.icon,
          lat: pLat,
          lng: pLng,
          address: addrParts.join(', ') || `${pLat.toFixed(4)}, ${pLng.toFixed(4)}`,
          phone: meta.hotline,
          open24x7: category !== 'pharmacy',
        };
      })
      .filter(Boolean) as Omit<EmergencyServicePOI, 'distanceKm'>[];
  } catch {
    return [];
  }
}

async function queryNominatimBoundedCategory(
  lat: number,
  lng: number,
  queryWord: string,
  category: EmergencyCategory,
  deltaDeg: number = 0.14
): Promise<Omit<EmergencyServicePOI, 'distanceKm'>[]> {
  try {
    const viewbox = `${(lng - deltaDeg).toFixed(4)},${(lat + deltaDeg).toFixed(4)},${(
      lng + deltaDeg
    ).toFixed(4)},${(lat - deltaDeg).toFixed(4)}`;
    const url = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&q=${encodeURIComponent(
      queryWord
    )}&viewbox=${viewbox}&bounded=1&limit=6`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(url, {
      headers: { 'User-Agent': 'CityFix-Civic/2.0 (https://cityfix-civic.vercel.app)' },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return [];

    const rows: any[] = await res.json();
    if (!Array.isArray(rows)) return [];
    const meta = EMERGENCY_CATEGORY_META[category];

    return rows
      .map(r => {
        const pLat = parseFloat(r.lat);
        const pLng = parseFloat(r.lon);
        if (Number.isNaN(pLat) || Number.isNaN(pLng)) return null;
        const rawName = r.name || (r.display_name ? String(r.display_name).split(',')[0].trim() : meta.label);
        return {
          id: `nom_${r.osm_type || 'n'}_${r.osm_id || `${pLat}_${pLng}`}`,
          name: rawName || meta.label,
          category,
          icon: meta.icon,
          lat: pLat,
          lng: pLng,
          address: r.display_name || `${pLat.toFixed(4)}, ${pLng.toFixed(4)}`,
          phone: meta.hotline,
          open24x7: category !== 'pharmacy',
        };
      })
      .filter(Boolean) as Omit<EmergencyServicePOI, 'distanceKm'>[];
  } catch {
    return [];
  }
}

async function queryOverpassFast(
  lat: number,
  lng: number,
  radiusMeters: number
): Promise<Omit<EmergencyServicePOI, 'distanceKm'>[]> {
  const query = `[out:json][timeout:6];(node["amenity"~"hospital|clinic|police|fire_station|pharmacy"](around:${radiusMeters},${lat},${lng});way["amenity"~"hospital|clinic|police|fire_station|pharmacy"](around:${radiusMeters},${lat},${lng}););out center 50;`;

  const endpoints = [
    'https://overpass-api.de/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter',
  ];

  for (const endpoint of endpoints) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4500);
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'CityFix-EmergencyRouter/2.0 (https://cityfix-civic.vercel.app)',
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (!res.ok) continue;

      const json = await res.json();
      const elements: any[] = Array.isArray(json?.elements) ? json.elements : [];
      if (elements.length === 0) continue;

      const list: Omit<EmergencyServicePOI, 'distanceKm'>[] = [];
      for (const el of elements) {
        const elLat = el.lat ?? el.center?.lat;
        const elLng = el.lon ?? el.center?.lon;
        if (typeof elLat !== 'number' || typeof elLng !== 'number') continue;

        const tags = el.tags || {};
        const amenityRaw = tags.amenity || 'hospital';
        const category = mapOsmAmenityCategory(amenityRaw);
        const meta = EMERGENCY_CATEGORY_META[category];
        const rawName = tags.name || tags['name:en'] || meta.label;
        const addrParts = [
          tags['addr:housename'],
          tags['addr:street'],
          tags['addr:suburb'],
          tags['addr:city'],
        ].filter(Boolean);

        list.push({
          id: `osm_${el.type}_${el.id}`,
          name: rawName,
          category,
          icon: meta.icon,
          lat: elLat,
          lng: elLng,
          address: addrParts.join(', ') || `${elLat.toFixed(4)}, ${elLng.toFixed(4)}`,
          phone: tags.phone || tags['contact:phone'] || meta.hotline,
          open24x7: tags.opening_hours === '24/7' || category !== 'pharmacy',
        });
      }
      if (list.length > 0) return list;
    } catch {
      // Try next mirror
    }
  }
  return [];
}

/**
 * Discovers real emergency services strictly around the user's `(lat, lng)` coordinates
 * using Overpass + bounded Photon + bounded Nominatim OSM APIs (never returns hardcoded Delhi data).
 */
export async function queryOverpassEmergencyServices(
  lat: number,
  lng: number,
  radiusMeters: number = 10000
): Promise<EmergencyServicePOI[]> {
  const bucket: EmergencyServicePOI[] = [];
  const seenKeys = new Set<string>();

  const [overpassItems, hospPhoton, polPhoton, firePhoton, pharmPhoton] = await Promise.all([
    queryOverpassFast(lat, lng, radiusMeters),
    queryPhotonNearbyCategory(lat, lng, 'hospital', 'hospital', 'hospital'),
    queryPhotonNearbyCategory(lat, lng, 'police', 'police', 'police'),
    queryPhotonNearbyCategory(lat, lng, 'fire', 'fire_station', 'fire_station'),
    queryPhotonNearbyCategory(lat, lng, 'pharmacy', 'pharmacy', 'pharmacy'),
  ]);

  for (const item of [...overpassItems, ...hospPhoton, ...polPhoton, ...firePhoton, ...pharmPhoton]) {
    addEmergencyItem(bucket, seenKeys, lat, lng, item, 60);
  }

  // If sparse results in smaller towns/rural areas, run bounded Nominatim queries for missing categories
  const presentCategories = new Set(bucket.map(b => b.category));
  const missingQueries: Array<Promise<Omit<EmergencyServicePOI, 'distanceKm'>[]>> = [];
  if (!presentCategories.has('hospital')) missingQueries.push(queryNominatimBoundedCategory(lat, lng, 'hospital', 'hospital'));
  if (!presentCategories.has('police')) missingQueries.push(queryNominatimBoundedCategory(lat, lng, 'police station', 'police'));
  if (!presentCategories.has('fire_station')) missingQueries.push(queryNominatimBoundedCategory(lat, lng, 'fire station', 'fire_station'));
  if (!presentCategories.has('pharmacy')) missingQueries.push(queryNominatimBoundedCategory(lat, lng, 'pharmacy', 'pharmacy'));

  if (missingQueries.length > 0) {
    const nomBatches = await Promise.all(missingQueries);
    for (const batch of nomBatches) {
      for (const item of batch) {
        addEmergencyItem(bucket, seenKeys, lat, lng, item, 60);
      }
    }
  }

  bucket.sort((a, b) => a.distanceKm - b.distanceKm);
  return bucket;
}

export async function fetchNearbyEmergencyServices(
  lat: number,
  lng: number,
  apiBaseUrl?: string
): Promise<EmergencyServicePOI[]> {
  // Query Photon/Overpass directly from the client first for user's own IP (fast, distributed rate-limit)
  const direct = await queryOverpassEmergencyServices(lat, lng, 10000);
  if (direct.length > 0) {
    return direct;
  }

  if (apiBaseUrl) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(
        `${apiBaseUrl}/emergency?lat=${lat}&lng=${lng}`,
        { signal: controller.signal, cache: 'no-store' }
      );
      clearTimeout(timeout);
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json?.data) && json.data.length > 0) {
          return json.data;
        }
      }
    } catch {}
  }

  return [];
}

export interface ApproxLocationResult {
  lat: number;
  lng: number;
  label: string;
  source: string;
}

/**
 * Fetches approximate live network geolocation from the server (/api/locate) or ipwho.is fallback
 * so devices without hardware GPS (or before GPS lock) start at the user's real area instead of a hardcoded city.
 */
export async function fetchLiveApproximateLocation(
  apiBaseUrl?: string
): Promise<ApproxLocationResult | null> {
  if (apiBaseUrl) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000);
      const res = await fetch(`${apiBaseUrl}/locate`, {
        signal: controller.signal,
        cache: 'no-store',
      });
      clearTimeout(timer);
      if (res.ok) {
        const json = await res.json();
        if (json?.success && typeof json.lat === 'number' && typeof json.lng === 'number') {
          return {
            lat: json.lat,
            lng: json.lng,
            label: json.label || 'Approximate Location',
            source: json.source || 'server-locate',
          };
        }
      }
    } catch {}
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const res = await fetch('https://ipwho.is/', { signal: controller.signal, cache: 'no-store' });
    clearTimeout(timer);
    if (res.ok) {
      const json = await res.json();
      if (json?.success && typeof json.latitude === 'number' && typeof json.longitude === 'number') {
        const label = [json.city, json.region, json.country].filter(Boolean).join(', ') || 'Network Location';
        return {
          lat: json.latitude,
          lng: json.longitude,
          label,
          source: 'ipwhois',
        };
      }
    }
  } catch {}

  return null;
}
