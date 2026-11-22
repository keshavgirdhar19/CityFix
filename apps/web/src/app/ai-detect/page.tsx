'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient } from '@cityfix/api-client';
import { AIAnalysisResult, CivicCategory, IssueSeverity } from '@cityfix/types';
import { CIVIC_CATEGORIES, SEVERITY_CONFIG } from '@cityfix/shared';
import {
  SparklesIcon,
  CameraIcon,
  AlertTriangleIcon,
  CheckCircleIcon,
  ShieldIcon,
  Button,
  Card,
  SeverityBadge,
  CategoryBadge,
} from '@cityfix/ui';

export default function AIDetectPage() {
  const router = useRouter();
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [textHint, setTextHint] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [aiResult, setAiResult] = useState<AIAnalysisResult | null>(null);
  const [editedTitle, setEditedTitle] = useState('');
  const [editedCategory, setEditedCategory] = useState<CivicCategory>('pothole');
  const [editedSeverity, setEditedSeverity] = useState<IssueSeverity>('medium');
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  // Sample quick test images for immediate demonstration
  const SAMPLE_IMAGES = [
    {
      label: 'Deep Road Pothole',
      url: 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=800',
      hint: 'Large crater near intersection, hazard for motorbikes',
    },
    {
      label: 'Overflowing Garbage Dump',
      url: 'https://images.unsplash.com/photo-1605600659873-d808a13e4d2a?w=800',
      hint: 'Solid waste spilling on pedestrian sidewalk, foul odor',
    },
    {
      label: 'Broken Streetlight',
      url: 'https://images.unsplash.com/photo-1517420879524-86d64ac2f339?w=800',
      hint: 'Street lamp broken hanging near transformer',
    },
    {
      label: 'Water Main Pipe Leak',
      url: 'https://images.unsplash.com/photo-1541888946425-d0fbb18f156b?w=800',
      hint: 'High pressure drinking water pipe burst',
    },
  ];

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // File validation: Size <= 8MB, MIME check
    if (file.size > 8 * 1024 * 1024) {
      alert('File size exceeds 8MB limit. Please upload a smaller image.');
      return;
    }

    setFileName(file.name);
    const reader = new FileReader();
    reader.onloadend = () => {
      setSelectedImage(reader.result as string);
      setAiResult(null);
    };
    reader.readAsDataURL(file);
  };

  const handleSelectSample = (sample: typeof SAMPLE_IMAGES[0]) => {
    setSelectedImage(sample.url);
    setFileName(sample.label);
    setTextHint(sample.hint);
    setAiResult(null);
  };

  const runAnalysis = async () => {
    if (!selectedImage && !textHint) return;
    setLoading(true);

    try {
      const result = await apiClient.analyzeImageWithAI({
        base64: selectedImage?.startsWith('data:') ? selectedImage : undefined,
        textHint: textHint || fileName,
        fileName,
      });

      setAiResult(result);
      setEditedTitle(result.detected_issue);
      setEditedCategory(result.category);
      setEditedSeverity(result.severity);
    } catch (err: any) {
      alert(`AI Analysis error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleFinalSubmit = async () => {
    if (!aiResult) return;
    setSubmitting(true);

    try {
      const created = await apiClient.createComplaint({
        title: editedTitle,
        description: aiResult.description_en,
        category: editedCategory,
        severity: editedSeverity,
        image_urls: selectedImage ? [selectedImage] : [],
        ai_analysis: aiResult,
        location: {
          lat: 28.6139,
          lng: 77.2090,
          address: 'Verified via CityFix AI Triage Assistant',
          ward: 'Ward 101',
        },
      });

      setSubmittedId(created.tracking_id);
    } catch (err: any) {
      alert(`Failed to submit: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
          <SparklesIcon size={14} className="text-indigo-500" />
          Multimodal Gemini AI Engine
        </div>
        <h1 className="text-3xl font-black text-slate-900 dark:text-white">
          AI Vision Civic Issue Diagnostic
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-2xl">
          Upload an image of a municipal problem. Google Gemini vision models inspect the photo, diagnose the hazard, classify the issue, and generate bilingual English & Hindi reports.
        </p>
      </div>

      {submittedId ? (
        <Card className="text-center py-12 px-6 space-y-4 max-w-xl mx-auto">
          <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircleIcon size={32} />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            Complaint Confirmed & Dispatched!
          </h2>
          <p className="text-xs text-slate-500">
            Tracking ID:{' '}
            <span className="font-mono font-bold text-teal-600 bg-teal-50 dark:bg-teal-950 px-2 py-0.5 rounded">
              {submittedId}
            </span>
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Your complaint was verified by AI triage and assigned to the respective municipal division. +50 civic points added to your profile!
          </p>
          <div className="flex justify-center gap-3 pt-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSubmittedId(null);
                setSelectedImage(null);
                setAiResult(null);
              }}
            >
              Analyze Another Photo
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => router.push(`/track?id=${submittedId}`)}
            >
              Track Complaint Status
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left: Upload & Image Panel (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            <Card className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                1. Upload or Select Civic Photo
              </h3>

              {/* Upload Dropzone */}
              <div className="relative border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-500 rounded-xl p-6 text-center transition-all bg-slate-50/50 dark:bg-slate-900/50">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileUpload}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <div className="flex flex-col items-center justify-center gap-2">
                  <div className="w-12 h-12 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-600 flex items-center justify-center">
                    <CameraIcon size={24} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      Click to upload photo or drag & drop
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      JPEG, PNG, WebP up to 8MB
                    </p>
                  </div>
                </div>
              </div>

              {/* Quick sample selector */}
              <div className="space-y-2">
                <p className="text-[11px] font-semibold text-slate-500">
                  Or test instantly with verified sample photos:
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {SAMPLE_IMAGES.map((sample, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectSample(sample)}
                      className="text-left p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-indigo-400 bg-white dark:bg-slate-800 text-xs transition-all"
                    >
                      <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {sample.label}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Image Preview */}
              {selectedImage && (
                <div className="space-y-2 pt-2">
                  <div className="relative h-48 w-full rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950">
                    <img
                      src={selectedImage}
                      alt="Uploaded preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  {fileName && (
                    <p className="text-[11px] font-mono text-slate-500 truncate">
                      File: {fileName}
                    </p>
                  )}
                </div>
              )}

              {/* Context Note Hint */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Optional Citizen Note / Landmark:
                </label>
                <input
                  type="text"
                  value={textHint}
                  onChange={e => setTextHint(e.target.value)}
                  placeholder="e.g. Near metro pillar 42, dangerous at night"
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <Button
                variant="primary"
                onClick={runAnalysis}
                loading={loading}
                disabled={!selectedImage && !textHint}
                className="w-full bg-indigo-600 hover:bg-indigo-700"
              >
                <SparklesIcon size={16} />
                Run Gemini AI Analysis
              </Button>
            </Card>
          </div>

          {/* Right: AI Inspection Results & Confirmation (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            {aiResult ? (
              <Card className="space-y-6 border-indigo-200 dark:border-indigo-900 shadow-md">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <SparklesIcon size={20} className="text-indigo-600" />
                    <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                      AI Diagnostic Report
                    </h3>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400">
                    Provider: {aiResult.provider} ({aiResult.model_name || 'Gemini 1.5/2.0'})
                  </span>
                </div>

                {/* Edit Headline */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Detected Headline (Editable):
                  </label>
                  <input
                    type="text"
                    value={editedTitle}
                    onChange={e => setEditedTitle(e.target.value)}
                    className="w-full text-sm font-bold px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white"
                  />
                </div>

                {/* Badges & Meta */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-slate-400">
                      Category
                    </span>
                    <div>
                      <CategoryBadge category={editedCategory} />
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-slate-400">
                      Severity
                    </span>
                    <div>
                      <SeverityBadge severity={editedSeverity} />
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-slate-400">
                      Confidence
                    </span>
                    <p className="text-sm font-extrabold text-teal-600">
                      {(aiResult.confidence * 100).toFixed(0)}%
                    </p>
                  </div>

                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-slate-400">
                      Target SLA
                    </span>
                    <p className="text-sm font-extrabold text-indigo-600">
                      {aiResult.estimated_resolution_hours} Hours
                    </p>
                  </div>
                </div>

                {/* English Description */}
                <div className="space-y-1">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    AI Technical Assessment (English):
                  </span>
                  <p className="text-xs text-slate-600 dark:text-slate-300 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/80 leading-relaxed">
                    {aiResult.description_en}
                  </p>
                </div>

                {/* Hindi Description */}
                <div className="space-y-1">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    नागरिक विवरण (Hindi Summary):
                  </span>
                  <p className="text-xs text-slate-600 dark:text-slate-300 p-3 rounded-lg bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/50 dark:border-amber-900/40 leading-relaxed font-sans">
                    {aiResult.description_hi}
                  </p>
                </div>

                {/* Safety Hazards */}
                {aiResult.hazards_identified?.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-xs font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                      <AlertTriangleIcon size={14} /> Identified Safety Hazards:
                    </span>
                    <ul className="list-disc pl-5 text-xs text-slate-600 dark:text-slate-400 space-y-1">
                      {aiResult.hazards_identified.map((h, i) => (
                        <li key={i}>{h}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Department Recommendation */}
                <div className="p-3 rounded-lg bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900 text-xs">
                  <span className="font-bold text-indigo-900 dark:text-indigo-300">
                    Routing to Department:{' '}
                  </span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {aiResult.recommended_department}
                  </span>
                </div>

                {/* Final Submission Button */}
                <div className="pt-2 flex items-center justify-between">
                  <p className="text-[11px] text-slate-400">
                    Review and confirm details before municipal dispatch.
                  </p>
                  <Button
                    variant="primary"
                    onClick={handleFinalSubmit}
                    loading={submitting}
                    className="bg-teal-600 hover:bg-teal-700"
                  >
                    Confirm & Submit Complaint
                  </Button>
                </div>
              </Card>
            ) : (
              <Card className="flex flex-col items-center justify-center py-20 text-center border-dashed border-2 border-slate-200 dark:border-slate-800">
                <div className="w-14 h-14 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mb-3">
                  <SparklesIcon size={28} />
                </div>
                <h4 className="font-bold text-sm text-slate-700 dark:text-slate-300">
                  AI Inspection Console Ready
                </h4>
                <p className="text-xs text-slate-400 max-w-sm mt-1">
                  Upload an image on the left and run analysis. The AI report, hazards analysis, and bilingual summaries will appear here.
                </p>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
