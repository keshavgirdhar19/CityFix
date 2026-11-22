import React, { useState } from 'react';
import { apiClient } from '@cityfix/api-client';
import { CivicCategory, IssueSeverity } from '@cityfix/types';
import { CIVIC_CATEGORIES, CITY_WARDS } from '@cityfix/shared';
import {
  AlertTriangleIcon,
  SparklesIcon,
  CameraIcon,
  CheckCircleIcon,
  Button,
  Card,
} from '@cityfix/ui';
import { saveLocalDraft } from '../services/offlineStore';

export default function ReportingView({ onNavigate }: { onNavigate: (view: string) => void }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<CivicCategory>('pothole');
  const [severity, setSeverity] = useState<IssueSeverity>('medium');
  const [ward, setWard] = useState('Ward 101');
  const [address, setAddress] = useState('Central Commercial District, Ward 101');
  const [submitting, setSubmitting] = useState(false);
  const [draftSaved, setDraftSaved] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const handleSaveDraft = async () => {
    if (!title.trim()) {
      alert('Please enter at least a title to save a draft.');
      return;
    }

    await saveLocalDraft({
      id: `draft-${Date.now()}`,
      title,
      description,
      category,
      severity,
      location: {
        lat: 28.6139,
        lng: 77.2090,
        address,
        ward,
      },
      local_image_paths: [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      sync_status: 'draft',
    });

    setDraftSaved(true);
    setTimeout(() => setDraftSaved(false), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setSubmitting(true);
    try {
      const created = await apiClient.createComplaint({
        title,
        description,
        category,
        severity,
        location: {
          lat: 28.6139,
          lng: 77.2090,
          address,
          ward,
        },
        image_urls: [
          'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=800',
        ],
      });

      setSubmittedId(created.tracking_id);
    } catch (e: any) {
      alert(`Submission error: ${e.message}`);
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
        <h2 className="text-2xl font-bold text-white">Issue Registered in Central Cloud!</h2>
        <p className="text-xs text-slate-400">
          Tracking ID: <span className="font-mono text-teal-400 font-bold">{submittedId}</span>
        </p>
        <p className="text-xs text-slate-400">
          Synchronized to both Website and Desktop applications simultaneously.
        </p>
        <div className="flex justify-center gap-3 pt-3">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setSubmittedId(null);
              setTitle('');
              setDescription('');
            }}
            className="border-slate-700 text-slate-300"
          >
            Create Another
          </Button>
          <Button
            size="sm"
            variant="primary"
            onClick={() => onNavigate('map')}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
          >
            🗺️ View on Live Map
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => onNavigate('management')}
            className="border-slate-700 text-slate-300"
          >
            Management Console
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-white">Create Civic Issue Report</h1>
          <p className="text-xs text-slate-400">
            Submit issues to the central cloud or save locally to offline SQLite storage.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {draftSaved && (
            <span className="text-xs font-bold text-teal-400">
              ✓ Saved to SQLite!
            </span>
          )}
          <Button
            size="sm"
            variant="outline"
            onClick={handleSaveDraft}
            className="border-slate-700 hover:bg-slate-800 text-slate-300"
          >
            Save as Offline Draft
          </Button>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <Card className="bg-slate-900/90 border-slate-800 space-y-4 p-6">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-300">
              Issue Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g. Hazardous open manhole cover after rainwater drainage clog"
              className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-700 bg-slate-950 text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300">
                Civic Category
              </label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value as CivicCategory)}
                className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-700 bg-slate-950 text-white focus:outline-none"
              >
                {Object.entries(CIVIC_CATEGORIES).map(([key, cat]) => (
                  <option key={key} value={key}>
                    {cat.name} ({cat.hindiName})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300">
                Severity Level
              </label>
              <select
                value={severity}
                onChange={e => setSeverity(e.target.value as IssueSeverity)}
                className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-700 bg-slate-950 text-white focus:outline-none"
              >
                <option value="low">Low (Standard)</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical (Immediate Emergency)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300">
                Municipal Ward
              </label>
              <select
                value={ward}
                onChange={e => setWard(e.target.value)}
                className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-700 bg-slate-950 text-white focus:outline-none"
              >
                {CITY_WARDS.map(w => (
                  <option key={w.ward} value={w.ward}>
                    {w.ward} — {w.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300">
                Address / Landmark
              </label>
              <input
                type="text"
                value={address}
                onChange={e => setAddress(e.target.value)}
                className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-700 bg-slate-950 text-white focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-300">
              Detailed Description
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Describe observations, traffic impact, or emergency signs..."
              className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-700 bg-slate-950 text-white focus:outline-none"
            />
          </div>

          <div className="pt-2 flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSaveDraft}
              className="border-slate-700 text-slate-300"
            >
              Save Draft
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={submitting}
              className="bg-teal-600 hover:bg-teal-700 text-white font-bold"
            >
              <AlertTriangleIcon size={14} />
              Submit to Central Cloud API
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
}
