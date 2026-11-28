'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { apiClient } from '@cityfix/api-client';
import { Complaint } from '@cityfix/types';
import { formatDate, timeAgo, STATUS_CONFIG } from '@cityfix/shared';
import {
  SearchIcon,
  CheckCircleIcon,
  ClockIcon,
  ThumbsUpIcon,
  MapPinIcon,
  CategoryBadge,
  SeverityBadge,
  StatusBadge,
  Card,
  Button,
} from '@cityfix/ui';

export default function TrackPage() {
  return (
    <React.Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-20 text-center text-slate-500">Loading Tracking Console...</div>}>
      <TrackContent />
    </React.Suspense>
  );
}

function TrackContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('id') || '';

  const [query, setQuery] = useState(initialQuery);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [selectedIssue, setSelectedIssue] = useState<Complaint | null>(null);

  useEffect(() => {
    loadAllComplaints();
  }, []);

  useEffect(() => {
    if (initialQuery && complaints.length > 0) {
      const match = complaints.find(
        c => c.tracking_id.toLowerCase() === initialQuery.toLowerCase() || c.id === initialQuery
      );
      if (match) setSelectedIssue(match);
    }
  }, [initialQuery, complaints]);

  const loadAllComplaints = async () => {
    const list = await apiClient.getComplaints();
    setComplaints(list);
    if (!selectedIssue && list.length > 0) {
      setSelectedIssue(list[0]);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) {
      loadAllComplaints();
      return;
    }
    const filtered = complaints.filter(
      c =>
        c.tracking_id.toLowerCase().includes(query.toLowerCase()) ||
        c.title.toLowerCase().includes(query.toLowerCase()) ||
        c.location.address.toLowerCase().includes(query.toLowerCase())
    );
    if (filtered.length > 0) {
      setSelectedIssue(filtered[0]);
    }
  };

  const handleUpvote = async (id: string) => {
    const updated = await apiClient.upvoteComplaint(id);
    setSelectedIssue({ ...updated });
    setComplaints(prev => prev.map(c => (c.id === id ? updated : c)));
  };

  const handleRemoveProblem = async (id: string) => {
    if (!window.confirm('Has this problem been fixed? Removing it will clear it permanently from the map and database.')) {
      return;
    }
    await apiClient.deleteComplaint(id);
    setComplaints(prev => {
      const next = prev.filter(c => c.id !== id && c.tracking_id !== id);
      setSelectedIssue(next.length > 0 ? next[0] : null);
      return next;
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-black text-slate-900 dark:text-white">
          Civic Complaint Tracking System
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          Follow your reported issue in real-time. Check department triage, crew assignment, and verified photographic resolution.
        </p>
      </div>

      {/* Tracking Search Input */}
      <Card className="p-4 bg-teal-50/50 dark:bg-teal-950/20 border-teal-200 dark:border-teal-900">
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Enter your Tracking ID (e.g. CFX-DEL-2024-0101) or address keyword..."
              className="w-full text-xs sm:text-sm pl-10 pr-4 py-2.5 rounded-lg border border-teal-300 dark:border-teal-800 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono"
            />
            <SearchIcon size={16} className="absolute left-3 top-3 text-teal-600" />
          </div>
          <Button type="submit" variant="primary" size="md" className="bg-teal-600 hover:bg-teal-700">
            Track Progress
          </Button>
        </form>
      </Card>

      {/* Main Layout: List (4 cols) & Detail Timeline (8 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Active Issues List (4 cols) */}
        <div className="lg:col-span-4 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Complaints in Municipal Queue ({complaints.length})
          </h3>
          <div className="space-y-2.5 max-h-[650px] overflow-y-auto pr-1">
            {complaints.map(item => (
              <div
                key={item.id}
                onClick={() => setSelectedIssue(item)}
                className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                  selectedIssue?.id === item.id
                    ? 'border-teal-500 bg-teal-50/50 dark:bg-teal-950/30 shadow-sm'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-mono font-bold text-teal-600">{item.tracking_id}</span>
                  <StatusBadge status={item.status} />
                </div>
                <h4 className="font-bold text-xs sm:text-sm text-slate-800 dark:text-slate-200 line-clamp-1">
                  {item.title}
                </h4>
                <p className="text-[11px] text-slate-400 mt-1 truncate">
                  {item.location.address}
                </p>
                <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400">
                  <span>{timeAgo(item.created_at)}</span>
                  <span className="font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1">
                    <ThumbsUpIcon size={12} /> {item.upvotes || 0}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Detailed Tracking Timeline (8 cols) */}
        <div className="lg:col-span-8">
          {selectedIssue ? (
            <Card className="space-y-6">
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                      {selectedIssue.tracking_id}
                    </span>
                    <span className="text-xs text-slate-400">
                      Reported {formatDate(selectedIssue.created_at)}
                    </span>
                  </div>
                  <h2 className="text-xl font-black text-slate-900 dark:text-white mt-1">
                    {selectedIssue.title}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleUpvote(selectedIssue.id)}
                    className="flex items-center gap-1.5"
                  >
                    <ThumbsUpIcon size={14} className="text-teal-600" />
                    Upvote ({selectedIssue.upvotes || 0})
                  </Button>
                  <button
                    type="button"
                    onClick={() => handleRemoveProblem(selectedIssue.id)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-all"
                  >
                    🗑️ Remove / Mark Fixed
                  </button>
                  <StatusBadge status={selectedIssue.status} />
                </div>
              </div>

              {/* Progress Stepper */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">
                  <span>1. Submitted</span>
                  <span>2. Verified</span>
                  <span>3. Work Dispatched</span>
                  <span>4. Resolved</span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-700 h-2.5 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-500 ${
                      selectedIssue.status === 'resolved'
                        ? 'w-full bg-emerald-500'
                        : selectedIssue.status === 'in_progress'
                        ? 'w-3/4 bg-amber-500'
                        : selectedIssue.status === 'verified'
                        ? 'w-2/4 bg-purple-500'
                        : 'w-1/4 bg-blue-500'
                    }`}
                  />
                </div>
                <p className="text-[11px] text-slate-400 mt-2">
                  Current Stage:{' '}
                  <strong className="text-slate-700 dark:text-slate-200">
                    {STATUS_CONFIG[selectedIssue.status]?.description}
                  </strong>
                </p>
              </div>

              {/* Photos & Location Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Citizen Photo Evidence:
                  </span>
                  <div className="h-44 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100">
                    {selectedIssue.image_urls?.[0] ? (
                      <img
                        src={selectedIssue.image_urls[0]}
                        alt={selectedIssue.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
                        No image provided
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-3">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Civic Metadata:
                  </span>
                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 space-y-2 text-xs">
                    <p><span className="font-semibold text-slate-500">Location:</span> {selectedIssue.location.address}</p>
                    <p><span className="font-semibold text-slate-500">Assigned Department:</span> {selectedIssue.department_name || 'Triage Ongoing'}</p>
                    <p><span className="font-semibold text-slate-500">Field Officer:</span> {selectedIssue.assigned_officer_name || 'Allocating crew'}</p>
                    <div className="flex gap-2 pt-1">
                      <CategoryBadge category={selectedIssue.category} />
                      <SeverityBadge severity={selectedIssue.severity} />
                    </div>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Citizen Description:
                </span>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
                  {selectedIssue.description}
                </p>
              </div>

              {/* Resolution Proof (if resolved) */}
              {selectedIssue.status === 'resolved' && (
                <div className="p-4 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-3">
                  <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-bold text-xs">
                    <CheckCircleIcon size={16} /> Official Resolution Completed
                  </div>
                  {selectedIssue.resolution_notes && (
                    <p className="text-xs text-emerald-900 dark:text-emerald-200">
                      {selectedIssue.resolution_notes}
                    </p>
                  )}
                  {selectedIssue.resolution_images?.[0] && (
                    <div className="h-40 w-64 rounded-lg overflow-hidden border border-emerald-200">
                      <img
                        src={selectedIssue.resolution_images[0]}
                        alt="Resolution proof"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                </div>
              )}

              <div className="pt-2 flex justify-between items-center text-xs text-slate-400">
                <Link
                  href={`/complaints/${selectedIssue.id}`}
                  className="font-bold text-teal-600 hover:underline"
                >
                  Open Full Dedicated Discussion Page →
                </Link>
                <span>Last updated {timeAgo(selectedIssue.updated_at)}</span>
              </div>
            </Card>
          ) : (
            <Card className="flex flex-col items-center justify-center py-20 text-center text-slate-400">
              <ClockIcon size={32} className="mb-2" />
              <p className="text-xs font-bold">Select a complaint from the left list to track its resolution timeline.</p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
