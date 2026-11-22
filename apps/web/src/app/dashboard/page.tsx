'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiClient } from '@cityfix/api-client';
import { Complaint, UserProfile } from '@cityfix/types';
import { BADGE_TIERS, timeAgo } from '@cityfix/shared';
import {
  ShieldIcon,
  SparklesIcon,
  AlertTriangleIcon,
  CheckCircleIcon,
  ClockIcon,
  ThumbsUpIcon,
  StatCard,
  StatusBadge,
  CategoryBadge,
  Card,
  Button,
} from '@cityfix/ui';

export default function DashboardPage() {
  const [user, setUser] = useState<UserProfile>(apiClient.getCurrentUser());
  const [myComplaints, setMyComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setUser(apiClient.getCurrentUser());
    apiClient.getComplaints().then(data => {
      // In demo, show issues submitted or relevant to citizen
      setMyComplaints(data);
      setLoading(false);
    });
  }, []);

  const totalPoints = user.points;
  const resolvedCount = myComplaints.filter(c => c.status === 'resolved').length;
  const inProgressCount = myComplaints.filter(c => c.status === 'in_progress').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Welcome Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-teal-700 via-teal-800 to-indigo-900 text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-xl shadow-teal-900/10">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-white/20 text-white border border-white/20">
              Citizen Profile: {user.ward}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black">
            Welcome back, {user.full_name}
          </h1>
          <p className="text-xs sm:text-sm text-teal-100 max-w-xl">
            You are ranked <strong className="text-white">#4 in {user.ward}</strong> this month with{' '}
            <strong className="text-white">{totalPoints} Civic Karma Points</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/report"
            className="px-4 py-2.5 rounded-xl font-bold text-xs bg-white text-teal-800 hover:bg-teal-50 transition-all shadow-md flex items-center gap-1.5"
          >
            <AlertTriangleIcon size={16} />
            Report Issue
          </Link>
          <Link
            href="/ai-detect"
            className="px-4 py-2.5 rounded-xl font-bold text-xs bg-teal-900/60 hover:bg-teal-900 text-white border border-teal-400/40 transition-all flex items-center gap-1.5"
          >
            <SparklesIcon size={16} />
            AI Image Diagnostic
          </Link>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Civic Points"
          value={totalPoints}
          subtitle="Earned from reports & votes"
          icon={<SparklesIcon size={22} className="text-amber-500" />}
          trend={{ value: '+50 pts recently', positive: true }}
        />
        <StatCard
          title="My Reports"
          value={myComplaints.length}
          subtitle="Submitted issues"
          icon={<ShieldIcon size={22} className="text-teal-500" />}
        />
        <StatCard
          title="Active Repairs"
          value={inProgressCount}
          subtitle="Municipal crews deployed"
          icon={<ClockIcon size={22} className="text-indigo-500" />}
        />
        <StatCard
          title="Verified Resolved"
          value={resolvedCount}
          subtitle="Fixed & verified by photos"
          icon={<CheckCircleIcon size={22} className="text-emerald-500" />}
        />
      </div>

      {/* Badges & Gamification Showcase */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
              Civic Badges & Achievements
            </h3>
            <p className="text-xs text-slate-500">
              Recognizing verified civic contributions and community action.
            </p>
          </div>
          <Link href="/leaderboard" className="text-xs font-bold text-teal-600 hover:underline">
            View Leaderboard →
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {BADGE_TIERS.map(badge => {
            const unlocked = totalPoints >= badge.minPoints;
            return (
              <div
                key={badge.id}
                className={`p-4 rounded-xl border text-center space-y-2 transition-all ${
                  unlocked
                    ? 'bg-amber-50/40 dark:bg-amber-950/20 border-amber-300 dark:border-amber-800/60 shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 opacity-50'
                }`}
              >
                <div className="text-3xl">{badge.icon}</div>
                <h4 className="font-bold text-xs text-slate-900 dark:text-white">
                  {badge.name}
                </h4>
                <p className="text-[10px] text-slate-500">
                  {unlocked ? 'Unlocked' : `Requires ${badge.minPoints} pts`}
                </p>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Reported Issues Table */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
            My Civic Reports & Tracked Issues
          </h3>
          <Link href="/report" className="text-xs font-bold text-teal-600 hover:underline">
            + New Report
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                <th className="pb-3">Tracking ID</th>
                <th className="pb-3">Issue Title</th>
                <th className="pb-3">Category</th>
                <th className="pb-3">Severity</th>
                <th className="pb-3">Status</th>
                <th className="pb-3">Upvotes</th>
                <th className="pb-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {myComplaints.map(item => (
                <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 font-mono font-bold text-teal-600">
                    {item.tracking_id}
                  </td>
                  <td className="py-3 font-semibold text-slate-900 dark:text-white max-w-xs truncate">
                    {item.title}
                  </td>
                  <td className="py-3">
                    <CategoryBadge category={item.category} />
                  </td>
                  <td className="py-3">
                    <span className="capitalize font-semibold text-slate-700 dark:text-slate-300">
                      {item.severity}
                    </span>
                  </td>
                  <td className="py-3">
                    <StatusBadge status={item.status} />
                  </td>
                  <td className="py-3 font-semibold text-slate-600 dark:text-slate-300">
                    {item.upvotes || 0}
                  </td>
                  <td className="py-3 text-right">
                    <Link
                      href={`/track?id=${item.tracking_id}`}
                      className="px-2.5 py-1 rounded text-xs font-bold bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300 hover:bg-teal-100"
                    >
                      Track →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
