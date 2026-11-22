'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient } from '@cityfix/api-client';
import { CivicCategory, ComplaintLocation, IssueSeverity } from '@cityfix/types';
import { CIVIC_CATEGORIES, CITY_WARDS } from '@cityfix/shared';
import {
  AlertTriangleIcon,
  MapPinIcon,
  CameraIcon,
  SparklesIcon,
  CheckCircleIcon,
  Button,
  Card,
} from '@cityfix/ui';
import CivicMap from '@/components/CivicMap';

export default function ReportPage() {
  const router = useRouter();

  // Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<CivicCategory>('pothole');
  const [severity, setSeverity] = useState<IssueSeverity>('medium');
  const [ward, setWard] = useState('Ward 101');
  const [address, setAddress] = useState('Ring Road, Near City Center');
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: 28.6139,
    lng: 77.2090,
  });
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [analyzingAI, setAnalyzingAI] = useState(false);
  const [aiNote, setAiNote] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [createdId, setCreatedId] = useState<string | null>(null);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const runQuickAICheck = async () => {
    if (!title && !description) {
      alert('Please enter a title or short description for AI to analyze.');
      return;
    }
    setAnalyzingAI(true);
    try {
      const res = await apiClient.analyzeImageWithAI({
        base64: imagePreview || undefined,
        textHint: `${title} ${description}`,
      });
      setCategory(res.category);
      setSeverity(res.severity);
      if (!description) setDescription(res.description_en);
      setAiNote(
        `AI Auto-Triage: Classified as "${res.category}" with severity "${res.severity}". Estimated resolution SLA: ${res.estimated_resolution_hours} hrs.`
      );
    } catch (err: any) {
      alert(`AI error: ${err.message}`);
    } finally {
      setAnalyzingAI(false);
    }
  };

  const handleLocationPicked = (loc: ComplaintLocation) => {
    setCoords({ lat: loc.lat, lng: loc.lng });
    setAddress(loc.address);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      alert('Please provide an issue title.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await apiClient.createComplaint({
        title,
        description,
        category,
        severity,
        location: {
          lat: coords.lat,
          lng: coords.lng,
          address,
          ward,
        },
        image_urls: imagePreview
          ? [imagePreview]
          : [
              'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=800',
            ],
      });

      setCreatedId(created.tracking_id);
    } catch (err: any) {
      alert(`Submission error: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  if (createdId) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center mx-auto">
          <CheckCircleIcon size={32} />
        </div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Complaint Successfully Registered!
        </h1>
        <p className="text-xs text-slate-500">
          Your tracking number is:
          <span className="ml-2 font-mono font-bold text-teal-600 bg-teal-50 dark:bg-teal-950 px-2 py-0.5 rounded">
            {createdId}
          </span>
        </p>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          We have routed this report directly to the department officer and sent an SMS confirmation. You earned +50 civic impact points!
        </p>
        <div className="pt-4 flex justify-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setCreatedId(null);
              setTitle('');
              setDescription('');
              setImagePreview(null);
            }}
          >
            Report Another Issue
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => router.push('/map')}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
          >
            🗺️ View on Live Map
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push(`/track?id=${createdId}`)}
          >
            Track Status
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <h1 className="text-3xl font-black text-slate-900 dark:text-white">
          Report a Civic Problem
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          Help municipal authorities fix broken infrastructure, sanitation hazards, water leaks, or road damage.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Form (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          <Card className="space-y-4">
            {/* Title */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Issue Title <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="e.g. Dangerous deep pothole after underpass curve"
                className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            {/* AI Assistant Quick Assist Button */}
            <div className="flex items-center justify-between p-3 rounded-lg bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900">
              <div className="flex items-center gap-2">
                <SparklesIcon size={16} className="text-indigo-600" />
                <span className="text-xs font-bold text-indigo-900 dark:text-indigo-300">
                  AI Auto-Triage & Categorization
                </span>
              </div>
              <button
                type="button"
                onClick={runQuickAICheck}
                disabled={analyzingAI}
                className="text-xs font-bold px-3 py-1 rounded bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50"
              >
                {analyzingAI ? 'Analyzing...' : 'Run Auto-Triage'}
              </button>
            </div>

            {aiNote && (
              <div className="p-3 rounded-lg bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 text-xs text-teal-800 dark:text-teal-200">
                {aiNote}
              </div>
            )}

            {/* Category */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Civic Category <span className="text-rose-500">*</span>
              </label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value as CivicCategory)}
                className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                {Object.entries(CIVIC_CATEGORIES).map(([key, cat]) => (
                  <option key={key} value={key}>
                    {cat.name} ({cat.hindiName}) — SLA: {cat.slaHours}h
                  </option>
                ))}
              </select>
            </div>

            {/* Severity */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Perceived Severity <span className="text-rose-500">*</span>
              </label>
              <div className="grid grid-cols-4 gap-2">
                {(['low', 'medium', 'high', 'critical'] as IssueSeverity[]).map(s => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSeverity(s)}
                    className={`py-2 px-2 text-center rounded-lg text-xs font-bold uppercase border transition-all ${
                      severity === s
                        ? s === 'critical'
                          ? 'bg-rose-500 text-white border-rose-600'
                          : s === 'high'
                          ? 'bg-orange-500 text-white border-orange-600'
                          : s === 'medium'
                          ? 'bg-amber-500 text-white border-amber-600'
                          : 'bg-emerald-500 text-white border-emerald-600'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Detailed Description
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Describe the exact location, dimension of damage, traffic impact, or any immediate hazards..."
                className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            {/* Photo Upload */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Photographic Evidence
              </label>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                  <CameraIcon size={16} className="text-teal-600" />
                  Choose File
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </label>
                <span className="text-[11px] text-slate-400">
                  {imagePreview ? 'Photo attached' : 'No photo chosen (default photo used)'}
                </span>
              </div>
              {imagePreview && (
                <div className="mt-2 h-32 w-48 rounded-lg overflow-hidden border border-slate-200">
                  <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* Right Map & Geolocation (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          <Card className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <MapPinIcon size={16} className="text-teal-600" />
              Pin Geolocation on Map
            </h3>

            {/* Ward selector */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Municipal Ward
              </label>
              <select
                value={ward}
                onChange={e => setWard(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                {CITY_WARDS.map(w => (
                  <option key={w.ward} value={w.ward}>
                    {w.ward} — {w.name} ({w.zone})
                  </option>
                ))}
              </select>
            </div>

            {/* Address */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Street / Landmark Address
              </label>
              <input
                type="text"
                value={address}
                onChange={e => setAddress(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            {/* Leaflet Picker Map */}
            <div className="space-y-1">
              <p className="text-[11px] text-slate-500">
                Click anywhere on the map to drop pin ({coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}):
              </p>
              <CivicMap
                pickerMode={true}
                onPickLocation={handleLocationPicked}
                height="240px"
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              loading={submitting}
              className="w-full bg-teal-600 hover:bg-teal-700 py-3 text-sm font-bold shadow-md shadow-teal-600/20"
            >
              <AlertTriangleIcon size={16} />
              Submit Official Civic Complaint
            </Button>
          </Card>
        </div>
      </form>
    </div>
  );
}
