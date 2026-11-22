import { AIAnalysisResult, CivicCategory, IssueSeverity } from '@cityfix/types';
import { runRuleBasedAIAnalysis, CIVIC_CATEGORIES } from '@cityfix/shared';

// Allowed free-tier compatible models
const DEFAULT_MODEL = process.env.GEMINI_MODEL || 'gemini-1.5-flash';

interface ImagePayload {
  base64?: string;
  mimeType?: string;
  textHint?: string;
  fileName?: string;
}

export async function analyzeCivicIssue(payload: ImagePayload): Promise<AIAnalysisResult> {
  const apiKey = process.env.GOOGLE_GEMINI_API_KEY;

  // 1. PRIMARY PROVIDER: Google Gemini API
  if (apiKey) {
    try {
      const geminiResult = await callGeminiVision(apiKey, payload);
      if (geminiResult) return geminiResult;
    } catch (err: any) {
      console.warn('[Gemini AI] Call failed or timed out, evaluating fallback:', err.message);
    }
  }

  // 2. SECONDARY OPTIONAL PROVIDER: Local Ollama (if running)
  try {
    const ollamaResult = await callOllamaLocal(payload);
    if (ollamaResult) return ollamaResult;
  } catch {
    // Ollama not reachable, move to rule-based fallback
  }

  // 3. TERTIARY FAIL-SAFE: Rule-based heuristic civic intelligence
  return runRuleBasedAIAnalysis(payload.textHint || 'civic infrastructure issue', {
    name: payload.fileName,
  });
}

async function callGeminiVision(
  apiKey: string,
  payload: ImagePayload
): Promise<AIAnalysisResult | null> {
  const model = DEFAULT_MODEL;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const prompt = `You are CityFix AI, an expert municipal civil engineer and civic triage AI.
Analyze this civic issue report or image.

Valid categories are EXACTLY one of:
- pothole
- garbage
- streetlight
- water_leakage
- drainage
- traffic
- damaged_road
- accessibility
- infrastructure
- public_safety

Valid severity is EXACTLY one of:
- low
- medium
- high
- critical

Respond ONLY with valid JSON in this exact structure:
{
  "detected_issue": "Short concise headline",
  "category": "one of the valid categories",
  "confidence": 0.95,
  "severity": "low|medium|high|critical",
  "severity_reason": "Detailed rationale explaining safety impact",
  "description_en": "Professional civic report in English (3-4 sentences)",
  "description_hi": "Professional civic report in formal Hindi (3-4 sentences)",
  "hazards_identified": ["Hazard 1", "Hazard 2"],
  "is_emergency": true/false,
  "recommended_department": "Municipal department name",
  "estimated_resolution_hours": 24
}`;

  const parts: any[] = [{ text: prompt }];

  if (payload.textHint) {
    parts.push({ text: `Citizen context notes: ${payload.textHint}` });
  }

  if (payload.base64) {
    // Strip header prefix if present (e.g. data:image/jpeg;base64,)
    const cleanBase64 = payload.base64.replace(/^data:image\/[a-zA-Z]+;base64,/, '');
    const mime = payload.mimeType || 'image/jpeg';
    parts.push({
      inline_data: {
        mime_type: mime,
        data: cleanBase64,
      },
    });
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 12000); // 12s timeout

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 800,
        responseMimeType: 'application/json',
      },
    }),
    signal: controller.signal,
  });

  clearTimeout(timeoutId);

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini API returned ${response.status}: ${errorText}`);
  }

  const json = await response.json();
  const textContent = json.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!textContent) return null;

  const parsed = JSON.parse(textContent);
  const cat = (parsed.category as CivicCategory) || 'pothole';
  const catMeta = CIVIC_CATEGORIES[cat] || CIVIC_CATEGORIES.pothole;

  return {
    detected_issue: parsed.detected_issue || `${catMeta.name} detected`,
    category: cat,
    confidence: parsed.confidence || 0.94,
    severity: (parsed.severity as IssueSeverity) || 'medium',
    severity_reason: parsed.severity_reason || 'Identified by Gemini vision model.',
    description_en: parsed.description_en || 'Civic infrastructure defect requiring attention.',
    description_hi: parsed.description_hi || catMeta.hindiName,
    hazards_identified: Array.isArray(parsed.hazards_identified)
      ? parsed.hazards_identified
      : ['Pedestrian and commuter hazard'],
    is_emergency: Boolean(parsed.is_emergency),
    recommended_department: parsed.recommended_department || catMeta.defaultDepartment,
    estimated_resolution_hours: Number(parsed.estimated_resolution_hours) || catMeta.slaHours,
    provider: 'gemini',
    model_name: model,
    analyzed_at: new Date().toISOString(),
  };
}

async function callOllamaLocal(payload: ImagePayload): Promise<AIAnalysisResult | null> {
  const ollamaUrl = process.env.OLLAMA_HOST || 'http://localhost:11434/api/generate';
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 3000);

  const res = await fetch(ollamaUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'llava',
      prompt: `Identify civic issue category and severity in JSON format for: ${payload.textHint || ''}`,
      format: 'json',
      stream: false,
    }),
    signal: controller.signal,
  });

  clearTimeout(timeoutId);

  if (res.ok) {
    const data = await res.json();
    const parsed = JSON.parse(data.response);
    return {
      ...runRuleBasedAIAnalysis(payload.textHint || 'issue'),
      detected_issue: parsed.detected_issue || 'Ollama detected issue',
      provider: 'ollama',
      model_name: 'ollama/llava',
    };
  }

  return null;
}
