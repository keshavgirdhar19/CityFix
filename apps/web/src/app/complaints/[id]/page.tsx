'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { apiClient } from '@cityfix/api-client';
import { Complaint, ComplaintUpdate } from '@cityfix/types';
import { formatDate, timeAgo } from '@cityfix/shared';
import {
  CheckCircleIcon,
  ClockIcon,
  ThumbsUpIcon,
  MapPinIcon,
  AlertTriangleIcon,
  CategoryBadge,
  SeverityBadge,
  StatusBadge,
  Button,
  Card,
} from '@cityfix/ui';

export default function ComplaintDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [rating, setRating] = useState<number>(5);
  const [ratingSubmitted, setRatingSubmitted] = useState(false);

  // Mock comments activity
  const [comments, setComments] = useState<ComplaintUpdate[]>([
    {
      id: 'cm-1',
      complaint_id: id,
      user_id: 'usr-1',
      user_name: 'Priya Sharma (Citizen)',
      user_role: 'citizen',
      comment: 'Water pipeline burst is causing traffic backlog towards Defence Colony. Urgent triage needed.',
      created_at: new Date(Date.now() - 16 * 3600 * 1000).toISOString(),
    },
    {
      id: 'cm-2',
      complaint_id: id,
      user_id: 'off-1',
      user_name: 'Er. Rajesh Sharma (Field Officer)',
      user_role: 'officer',
      comment: 'Work order #7821 dispatched to emergency repair squad. Excavation will commence at 14:00.',
      created_at: new Date(Date.now() - 8 * 3600 * 1000).toISOString(),
    },
  ]);

  useEffect(() => {
    if (id) {
      apiClient.getComplaintById(id).then(data => {
        setComplaint(data);
        setLoading(false);
      });
    }
  }, [id]);

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    setSubmittingComment(true);
    const currentUser = apiClient.getCurrentUser();
    const newComment: ComplaintUpdate = {
      id: `cm-${Date.now()}`,
      complaint_id: id,
      user_id: currentUser.id,
      user_name: `${currentUser.full_name} (${currentUser.role})`,
      user_role: currentUser.role,
      comment: commentText,
      created_at: new Date().toISOString(),
    };

    setTimeout(() => {
      setComments(prev => [...prev, newComment]);
      setCommentText('');
      setSubmittingComment(false);
    }, 400);
  };

  const handleRatingSubmit = () => {
    setRatingSubmitted(true);
    alert(`Thank you! Your ${rating}-star feedback and citizen satisfaction score were saved.`);
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center text-slate-500">
        Loading complaint record...
      </div>
    );
  }

  if (!complaint) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="text-xl font-bold text-slate-800">Complaint Not Found</h2>
        <Link href="/track" className="text-xs font-bold text-teal-600">
          ← Back to Tracking Search
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Breadcrumb */}
      <div className="text-xs text-slate-400 flex items-center gap-2">
        <Link href="/track" className="hover:text-teal-600">Tracking</Link>
        <span>/</span>
        <span className="font-mono text-slate-600 dark:text-slate-300">{complaint.tracking_id}</span>
      </div>

      {/* Main Issue Header Card */}
      <Card className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                {complaint.tracking_id}
              </span>
              <span className="text-xs text-slate-400">
                Reported {formatDate(complaint.created_at)}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mt-1">
              {complaint.title}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <CategoryBadge category={complaint.category} />
            <SeverityBadge severity={complaint.severity} />
            <StatusBadge status={complaint.status} />
          </div>
        </div>

        {/* Photos Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Reported Issue Photograph:
            </span>
            <div className="h-60 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100">
              {complaint.image_urls?.[0] ? (
                <img
                  src={complaint.image_urls[0]}
                  alt={complaint.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
                  No image attached
                </div>
              )}
            </div>
          </div>

          {complaint.resolution_images?.[0] && (
            <div className="space-y-1">
              <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                <CheckCircleIcon size={14} /> Resolution Completion Proof:
              </span>
              <div className="h-60 rounded-xl overflow-hidden border border-emerald-300 dark:border-emerald-800 bg-emerald-50">
                <img
                  src={complaint.resolution_images[0]}
                  alt="Resolution Proof"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          )}
        </div>

        {/* Description & Location */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div className="md:col-span-2 space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Citizen Problem Description
            </h3>
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
              {complaint.description}
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Location Details
            </h3>
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-xs space-y-2 text-slate-600 dark:text-slate-300">
              <p><strong className="text-slate-900 dark:text-white">Ward:</strong> {complaint.location.ward}</p>
              <p><strong className="text-slate-900 dark:text-white">Address:</strong> {complaint.location.address}</p>
              <p><strong className="text-slate-900 dark:text-white">GPS Coordinates:</strong> {complaint.location.lat.toFixed(4)}, {complaint.location.lng.toFixed(4)}</p>
              <p><strong className="text-slate-900 dark:text-white">Department:</strong> {complaint.department_name || 'Assigned Division'}</p>
            </div>
          </div>
        </div>

        {/* Citizen Satisfaction Feedback (if resolved) */}
        {complaint.status === 'resolved' && (
          <div className="p-5 rounded-xl bg-teal-50/60 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-teal-800 dark:text-teal-200 flex items-center gap-1.5">
              <CheckCircleIcon size={16} /> Rate Quality of Resolution
            </h3>
            <p className="text-xs text-teal-700 dark:text-teal-300">
              Are you satisfied with how the municipal crew resolved this issue? Your rating impacts the ward health score.
            </p>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map(star => (
                <button
                  key={star}
                  onClick={() => setRating(star)}
                  disabled={ratingSubmitted}
                  className={`text-xl ${star <= rating ? 'text-amber-500' : 'text-slate-300'}`}
                >
                  ★
                </button>
              ))}
              <Button
                variant="primary"
                size="sm"
                onClick={handleRatingSubmit}
                disabled={ratingSubmitted}
                className="ml-4 bg-teal-600 hover:bg-teal-700 text-xs"
              >
                {ratingSubmitted ? 'Feedback Recorded!' : 'Submit Rating'}
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Public Discussion & Activity Updates */}
      <Card className="space-y-6">
        <h3 className="text-sm font-black text-slate-900 dark:text-white pb-3 border-b border-slate-100 dark:border-slate-800">
          Activity Updates & Citizen Comments ({comments.length})
        </h3>

        <div className="space-y-4">
          {comments.map(c => (
            <div
              key={c.id}
              className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-1 text-xs"
            >
              <div className="flex items-center justify-between font-semibold text-slate-800 dark:text-slate-200">
                <span className={c.user_role === 'officer' ? 'text-teal-600 dark:text-teal-400 font-bold' : ''}>
                  {c.user_name}
                </span>
                <span className="text-[11px] text-slate-400 font-normal">
                  {timeAgo(c.created_at)}
                </span>
              </div>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
                {c.comment}
              </p>
            </div>
          ))}
        </div>

        {/* Comment Input */}
        <form onSubmit={handleAddComment} className="space-y-3 pt-2">
          <textarea
            rows={2}
            value={commentText}
            onChange={e => setCommentText(e.target.value)}
            placeholder="Post an update, add more details, or report current status..."
            className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
          <div className="flex justify-end">
            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={submittingComment}
              disabled={!commentText.trim()}
              className="bg-teal-600 hover:bg-teal-700"
            >
              Post Comment
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
