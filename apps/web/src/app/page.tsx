'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiClient } from '@cityfix/api-client';
import { Complaint } from '@cityfix/types';
import {
  ShieldIcon,
  SparklesIcon,
  AlertTriangleIcon,
  CheckCircleIcon,
  ClockIcon,
  MapPinIcon,
  ThumbsUpIcon,
  StatCard,
} from '@cityfix/ui';
import CivicMap from '@/components/CivicMap';

export default function LandingPage() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [stats, setStats] = useState({
    resolved: 1420,
    activeCitizens: 8450,
    avgHours: 28,
    healthScore: 84,
  });

  useEffect(() => {
    apiClient.getComplaints().then(data => setComplaints(data));
  }, []);

  const resolvedShowcase = complaints.filter(c => c.status === 'resolved');

  return (
    <div className="space-y-20 pb-20 overflow-hidden">
      {/* 1. ANIMATED HERO SECTION */}
      <section className="relative pt-12 pb-20 lg:pt-20 lg:pb-28 overflow-hidden bg-gradient-to-b from-teal-500/10 via-transparent to-transparent">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-teal-100/40 via-transparent to-transparent dark:from-teal-950/20" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold tracking-wide uppercase bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 shadow-sm">
              <SparklesIcon size={14} className="text-teal-500" />
              AI-Powered Civic Management Ecosystem
            </div>

            <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-slate-900 dark:text-white leading-[1.15]">
              Your City. Your Voice.{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-600 to-indigo-600">
                Your Impact.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
              Empowering citizens to report, track, and resolve urban infrastructure problems in real-time.
              Backed by Google Gemini vision AI, transparent GIS mapping, and direct municipal officer dispatch.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
              <Link
                href="/report"
                className="w-full sm:w-auto px-7 py-3.5 rounded-xl font-bold text-sm bg-teal-600 hover:bg-teal-700 text-white shadow-lg shadow-teal-600/25 transition-all flex items-center justify-center gap-2"
              >
                <AlertTriangleIcon size={18} />
                Report Civic Issue
              </Link>
              <Link
                href="/ai-detect"
                className="w-full sm:w-auto px-7 py-3.5 rounded-xl font-bold text-sm bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-600/25 transition-all flex items-center justify-center gap-2"
              >
                <SparklesIcon size={18} />
                AI Image Diagnostic
              </Link>
              <Link
                href="/map"
                className="w-full sm:w-auto px-7 py-3.5 rounded-xl font-bold text-sm bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 transition-all flex items-center justify-center gap-2"
              >
                <MapPinIcon size={18} />
                Explore City Map
              </Link>
            </div>

            {/* Direct App Downloads Banner */}
            <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
              <a
                href="/CityFix.apk"
                download="CityFix.apk"
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-black text-xs shadow-xl shadow-indigo-500/25 transition-all flex items-center gap-2 hover:scale-105"
                title="Download Standalone Android APK"
              >
                <span className="text-lg">📱</span>
                <div className="text-left">
                  <p className="text-[10px] uppercase font-bold text-indigo-200">Android Release</p>
                  <p className="text-xs font-black">Download Standalone APK (10.8 MB)</p>
                </div>
              </a>
              <div className="px-5 py-3 rounded-xl bg-slate-900/80 border border-slate-700 text-slate-300 text-xs font-bold flex items-center gap-2">
                <span className="text-lg">💻</span>
                <div className="text-left">
                  <p className="text-[10px] uppercase font-bold text-slate-400">Windows Release</p>
                  <p className="text-xs font-black text-white">Standalone EXE (188 MB in /deploy)</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. CIVIC KPI METRICS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-12">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Issues Resolved"
            value={`${stats.resolved}+`}
            subtitle="Verified with photo evidence"
            icon={<CheckCircleIcon size={24} className="text-emerald-500" />}
            trend={{ value: '+14% this month', positive: true }}
          />
          <StatCard
            title="Avg Resolution Time"
            value={`${stats.avgHours} hrs`}
            subtitle="SLA compliance: 92.4%"
            icon={<ClockIcon size={24} className="text-teal-500" />}
            trend={{ value: '-6 hrs faster', positive: true }}
          />
          <StatCard
            title="Active Citizens"
            value={`${stats.activeCitizens.toLocaleString()}`}
            subtitle="Participating across 8 wards"
            icon={<ShieldIcon size={24} className="text-indigo-500" />}
            trend={{ value: '+320 this week', positive: true }}
          />
          <StatCard
            title="City Health Index"
            value={`${stats.healthScore}/100`}
            subtitle="Overall infrastructure rating"
            icon={<SparklesIcon size={24} className="text-amber-500" />}
            trend={{ value: '+3.2 pts', positive: true }}
          />
        </div>
      </section>

      {/* 3. INTERACTIVE CITY MAP PREVIEW */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Live Civic Issues Map
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Real-time geographic distribution of reported potholes, garbage dumps, water leaks, and streetlight outages.
              </p>
            </div>
            <Link
              href="/map"
              className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline flex items-center gap-1"
            >
              Open Fullscreen GIS View →
            </Link>
          </div>

          <CivicMap complaints={complaints} height="420px" />
        </div>
      </section>

      {/* 4. HOW IT WORKS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            How CityFix Works
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            A transparent 4-stage pipeline from citizen detection to verified municipal resolution.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
            <div className="w-10 h-10 rounded-lg bg-teal-50 dark:bg-teal-950 flex items-center justify-center text-teal-600 font-bold text-base border border-teal-200 dark:border-teal-800">
              1
            </div>
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">
              Citizen Photo Upload
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Snap a photo of the pothole, water leak, or overflowing dumpster. Geolocation tags it automatically.
            </p>
          </div>

          <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
            <div className="w-10 h-10 rounded-lg bg-indigo-50 dark:bg-indigo-950 flex items-center justify-center text-indigo-600 font-bold text-base border border-indigo-200 dark:border-indigo-800">
              2
            </div>
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">
              Gemini Vision AI Triage
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              AI analyzes the hazard severity, categorizes the problem, generates bilingual summaries, and checks for duplicates.
            </p>
          </div>

          <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
            <div className="w-10 h-10 rounded-lg bg-amber-50 dark:bg-amber-950 flex items-center justify-center text-amber-600 font-bold text-base border border-amber-200 dark:border-amber-800">
              3
            </div>
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">
              Direct Officer Dispatch
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Routed straight to the respective municipal division (PWD, Jal Board, Sanitation) with real-time tracking.
            </p>
          </div>

          <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950 flex items-center justify-center text-emerald-600 font-bold text-base border border-emerald-200 dark:border-emerald-800">
              4
            </div>
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">
              Verified Resolution
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Repair crews upload completion photos. Citizens confirm resolution, rate work quality, and earn civic points.
            </p>
          </div>
        </div>
      </section>

      {/* 5. RECENT RESOLVED SHOWCASE (BEFORE / AFTER) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              Recent Verified Resolutions
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Transparent before-and-after proof of municipal action delivered through CityFix.
            </p>
          </div>
          <Link
            href="/transparency"
            className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline"
          >
            View Transparency Scorecard →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {resolvedShowcase.length > 0 ? (
            resolvedShowcase.map(issue => (
              <div
                key={issue.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm p-5 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-teal-600 bg-teal-50 dark:bg-teal-950/60 px-2 py-0.5 rounded">
                    {issue.tracking_id}
                  </span>
                  <span className="text-xs font-semibold text-emerald-600 flex items-center gap-1">
                    <CheckCircleIcon size={14} /> Resolved in 24 hrs
                  </span>
                </div>

                <h3 className="font-bold text-base text-slate-900 dark:text-white">
                  {issue.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {issue.location.address} • {issue.location.ward}
                </p>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-rose-500">
                      Reported Issue
                    </span>
                    <div className="h-32 rounded-lg bg-slate-100 overflow-hidden relative border border-slate-200 dark:border-slate-800">
                      <img
                        src={issue.image_urls[0]}
                        alt="Before fix"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-500">
                      Municipal Fix
                    </span>
                    <div className="h-32 rounded-lg bg-slate-100 overflow-hidden relative border border-slate-200 dark:border-slate-800">
                      <img
                        src={issue.resolution_images?.[0] || issue.image_urls[0]}
                        alt="After fix"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                </div>

                {issue.resolution_notes && (
                  <div className="p-3 rounded-lg bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40 text-xs text-emerald-900 dark:text-emerald-300">
                    <span className="font-bold">Official Note: </span>
                    {issue.resolution_notes}
                  </div>
                )}
              </div>
            ))
          ) : (
            <p className="text-xs text-slate-500">No resolved issues yet.</p>
          )}
        </div>
      </section>

      {/* 6. CALL TO ACTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-gradient-to-r from-teal-700 to-indigo-800 text-white p-8 sm:p-12 text-center space-y-6 shadow-xl shadow-teal-900/10">
          <h2 className="text-2xl sm:text-4xl font-extrabold max-w-xl mx-auto">
            Ready to make your neighborhood cleaner, safer, and better?
          </h2>
          <p className="text-xs sm:text-sm text-teal-100 max-w-lg mx-auto">
            Join thousands of active citizens who report issues in seconds, participate in community drives, and earn civic recognition badges.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
            <Link
              href="/register"
              className="px-6 py-3 rounded-xl font-bold text-xs bg-white text-teal-800 hover:bg-teal-50 transition-all shadow-md"
            >
              Create Free Citizen Account
            </Link>
            <Link
              href="/report"
              className="px-6 py-3 rounded-xl font-bold text-xs bg-teal-900/60 hover:bg-teal-900 text-white border border-teal-400/30 transition-all"
            >
              Report Issue Anonymously
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
