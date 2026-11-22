import { NextRequest, NextResponse } from 'next/server';
import { apiClient } from '@cityfix/api-client';
import { calculateDistanceKm } from '@cityfix/shared';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { title, description, category, lat, lng } = body;

    const allComplaints = await apiClient.getComplaints({ status: 'all' });
    const candidates = allComplaints.filter(c => c.status !== 'resolved' && c.status !== 'rejected');

    const duplicates: Array<{ complaint: any; similarity: number; distanceKm: number }> = [];

    for (const item of candidates) {
      let score = 0;
      if (item.category === category) score += 40;

      // Distance check
      let distance = 999;
      if (lat && lng && item.location.lat && item.location.lng) {
        distance = calculateDistanceKm(lat, lng, item.location.lat, item.location.lng);
        if (distance < 0.2) score += 40; // within 200 meters
        else if (distance < 0.5) score += 25; // within 500 meters
      }

      // Title/Description overlap
      const wordsA = new Set(`${title} ${description}`.toLowerCase().split(/\s+/));
      const wordsB = new Set(`${item.title} ${item.description}`.toLowerCase().split(/\s+/));
      const intersection = Array.from(wordsA).filter(w => w.length > 3 && wordsB.has(w));
      if (intersection.length >= 2) score += 20;

      if (score >= 60) {
        duplicates.push({
          complaint: item,
          similarity: Math.min(score, 99),
          distanceKm: distance,
        });
      }
    }

    duplicates.sort((a, b) => b.similarity - a.similarity);

    return NextResponse.json({
      success: true,
      has_potential_duplicates: duplicates.length > 0,
      duplicates,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
