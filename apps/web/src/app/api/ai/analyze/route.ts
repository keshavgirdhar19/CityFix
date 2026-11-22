import { NextRequest, NextResponse } from 'next/server';
import { analyzeCivicIssue } from '@/lib/gemini';
import { checkRateLimit } from '@/lib/rateLimit';

export async function POST(req: NextRequest) {
  try {
    // Rate Limiting: Max 10 requests per minute per IP to prevent AI quota exhaustion
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0] || 'anonymous-client';
    const rateCheck = checkRateLimit(`ai-analyze:${ip}`, 10, 60 * 1000);

    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: `Rate limit exceeded. Please wait ${rateCheck.resetInSec}s before submitting another image for AI analysis.`,
        },
        { status: 429 }
      );
    }

    const body = await req.json();
    const result = await analyzeCivicIssue(body);
    return NextResponse.json({ success: true, result });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
