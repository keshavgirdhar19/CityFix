import React, { useState } from 'react';
import { apiClient } from '@cityfix/api-client';
import { AIAnalysisResult, CivicCategory, IssueSeverity } from '@cityfix/types';
import {
  SparklesIcon,
  CameraIcon,
  AlertTriangleIcon,
  CheckCircleIcon,
  Button,
  Card,
  CategoryBadge,
  SeverityBadge,
} from '@cityfix/ui';

export default function AIDetectView({ onNavigate }: { onNavigate: (view: string) => void }) {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [fileName, setFileName] = useState('');
  const [textHint, setTextHint] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AIAnalysisResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const SAMPLES = [
    { label: 'Deep Asphalt Pothole', url: 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=800', hint: 'Severe crater causing traffic swerve' },
    { label: 'Solid Waste Overflow', url: 'https://images.unsplash.com/photo-1605600659873-d808a13e4d2a?w=800', hint: 'Garbage heap blocking pedestrian footpath' },
    { label: 'Broken Streetlight', url: 'https://images.unsplash.com/photo-1517420879524-86d64ac2f339?w=800', hint: 'Street lamp pole broken hanging low' },
  ];

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onloadend = () => setSelectedImage(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleRunAI = async () => {
    if (!selectedImage && !textHint) return;
    setLoading(true);
    try {
      const res = await apiClient.analyzeImageWithAI({
        base64: selectedImage?.startsWith('data:') ? selectedImage : undefined,
        textHint: textHint || fileName,
        fileName,
      });
      setResult(res);
    } catch (e: any) {
      alert(`AI Error: ${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmSubmit = async () => {
    if (!result) return;
    setSubmitting(true);
    try {
      const created = await apiClient.createComplaint({
        title: result.detected_issue,
        description: result.description_en,
        category: result.category,
        severity: result.severity,
        image_urls: selectedImage ? [selectedImage] : [],
        ai_analysis: result,
        location: {
          lat: 28.6139,
          lng: 77.2090,
          address: 'Verified via CityFix Desktop AI Triage',
          ward: 'Ward 101',
        },
      });
      setSubmittedId(created.tracking_id);
    } catch (e: any) {
      alert(`Submit error: ${e.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedId) {
    return (
      <Card className="max-w-xl mx-auto my-12 p-8 text-center space-y-4 bg-slate-900 border-slate-800">
        <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
          <CheckCircleIcon size={32} />
        </div>
        <h2 className="text-2xl font-bold text-white">AI Complaint Dispatched!</h2>
        <p className="text-xs text-slate-400">
          Tracking ID: <span className="font-mono text-teal-400 font-bold">{submittedId}</span>
        </p>
        <div className="flex justify-center gap-3 pt-3">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setSubmittedId(null);
              setSelectedImage(null);
              setResult(null);
            }}
            className="border-slate-700 text-slate-300"
          >
            Analyze Another
          </Button>
          <Button
            size="sm"
            variant="primary"
            onClick={() => onNavigate('management')}
            className="bg-teal-600 text-white"
          >
            Go to Management Console
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 mb-2">
          <SparklesIcon size={12} />
          Google Gemini 2.0 / 1.5 Vision Model
        </div>
        <h1 className="text-2xl font-black text-white">
          AI Vision Civic Issue Diagnostic Tool
        </h1>
        <p className="text-xs text-slate-400">
          Multimodal vision inspection for municipal incident photographs with bilingual report generation.
        </p>
      </div>

      <div className="grid grid-cols-12 gap-6">
        {/* Left: Input (5 cols) */}
        <div className="col-span-5 space-y-4">
          <Card className="bg-slate-900 border-slate-800 p-5 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              1. Select Incident Photo
            </h3>

            <div className="relative border-2 border-dashed border-slate-700 hover:border-indigo-500 rounded-xl p-5 text-center transition-all bg-slate-950">
              <input
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <div className="flex flex-col items-center justify-center gap-2">
                <CameraIcon size={24} className="text-indigo-400" />
                <p className="text-xs font-bold text-slate-300">
                  Click to select photo or drag & drop
                </p>
              </div>
            </div>

            {/* Quick samples */}
            <div className="space-y-2">
              <p className="text-[11px] font-semibold text-slate-400">
                Or pick a verified test image:
              </p>
              <div className="space-y-1.5">
                {SAMPLES.map((s, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      setSelectedImage(s.url);
                      setFileName(s.label);
                      setTextHint(s.hint);
                    }}
                    className="w-full text-left p-2 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs text-slate-300 transition-colors"
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {selectedImage && (
              <div className="h-44 rounded-lg overflow-hidden border border-slate-800">
                <img src={selectedImage} alt="Preview" className="w-full h-full object-cover" />
              </div>
            )}

            <Button
              variant="primary"
              onClick={handleRunAI}
              loading={loading}
              disabled={!selectedImage && !textHint}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs"
            >
              <SparklesIcon size={14} /> Run Gemini Vision Analysis
            </Button>
          </Card>
        </div>

        {/* Right: AI Output (7 cols) */}
        <div className="col-span-7">
          {result ? (
            <Card className="bg-slate-900 border-slate-800 p-5 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-xs font-bold text-indigo-400 flex items-center gap-1.5">
                  <SparklesIcon size={14} /> AI Diagnostic Result
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  {result.provider} ({result.model_name || 'Gemini 1.5/2.0'})
                </span>
              </div>

              <div>
                <h3 className="font-extrabold text-base text-white">
                  {result.detected_issue}
                </h3>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="p-2.5 rounded bg-slate-950 border border-slate-800 text-xs">
                  <span className="text-[10px] uppercase text-slate-400 font-bold block">Category</span>
                  <CategoryBadge category={result.category} className="mt-1" />
                </div>
                <div className="p-2.5 rounded bg-slate-950 border border-slate-800 text-xs">
                  <span className="text-[10px] uppercase text-slate-400 font-bold block">Severity</span>
                  <SeverityBadge severity={result.severity} className="mt-1" />
                </div>
                <div className="p-2.5 rounded bg-slate-950 border border-slate-800 text-xs">
                  <span className="text-[10px] uppercase text-slate-400 font-bold block">Target SLA</span>
                  <span className="font-bold text-teal-400 mt-1 block">{result.estimated_resolution_hours} Hours</span>
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-xs font-bold text-slate-300">Technical Assessment (English):</span>
                <p className="text-xs text-slate-300 p-3 rounded bg-slate-950 leading-relaxed">
                  {result.description_en}
                </p>
              </div>

              <div className="space-y-1">
                <span className="text-xs font-bold text-slate-300">नागरिक विवरण (Hindi):</span>
                <p className="text-xs text-amber-200/90 p-3 rounded bg-amber-950/20 border border-amber-900/40 leading-relaxed font-sans">
                  {result.description_hi}
                </p>
              </div>

              <div className="pt-2 flex justify-end">
                <Button
                  variant="primary"
                  onClick={handleConfirmSubmit}
                  loading={submitting}
                  className="bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs"
                >
                  Confirm & Dispatch to Cloud
                </Button>
              </div>
            </Card>
          ) : (
            <Card className="bg-slate-900/60 border-slate-800 border-dashed border-2 flex flex-col items-center justify-center py-24 text-center text-slate-500">
              <SparklesIcon size={32} className="mb-2 text-slate-600" />
              <p className="text-xs font-bold">Upload an incident image and click Run to inspect with Gemini AI</p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
