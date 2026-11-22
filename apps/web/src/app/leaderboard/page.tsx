'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { BADGE_TIERS } from '@cityfix/shared';
import {
  ShieldIcon,
  SparklesIcon,
  CheckCircleIcon,
  Card,
  StatCard,
} from '@cityfix/ui';

export default function LeaderboardPage() {
  const [activeTab, setActiveTab] = useState<'citizens' | 'wards'>('citizens');

  const TOP_CITIZENS = [
    { rank: 1, name: 'Vikram Joshi', ward: 'Ward 103 (Karol Bagh)', points: 1420, badges: ['clean_city_hero', 'eagle_eye'], reports: 28 },
    { rank: 2, name: 'Ananya Verma', ward: 'Ward 101 (Civil Lines)', points: 1180, badges: ['clean_city_hero'], reports: 22 },
    { rank: 3, name: 'Priya Sharma', ward: 'Ward 104 (Lajpat Nagar)', points: 890, badges: ['eagle_eye', 'civic_guardian'], reports: 19 },
    { rank: 4, name: 'Arjun Mehra (You)', ward: 'Ward 104 (Lajpat Nagar)', points: 340, badges: ['first_responder', 'civic_guardian'], reports: 7 },
    { rank: 5, name: 'Rahul Sen', ward: 'Ward 102 (Connaught Place)', points: 310, badges: ['first_responder'], reports: 6 },
    { rank: 6, name: 'Gurpreet Singh', ward: 'Ward 105 (Mayur Vihar)', points: 280, badges: ['first_responder'], reports: 5 },
  ];

  const WARD_RANKINGS = [
    { rank: 1, ward: 'Ward 102', name: 'Connaught Place & Barakhamba', healthScore: 91, resolvedPct: '94%', activeCitizens: 310, badge: '🏆 Cleanest Commercial Ward' },
    { rank: 2, ward: 'Ward 101', name: 'Civil Lines & Raj Bhavan', healthScore: 86, resolvedPct: '89%', activeCitizens: 120, badge: '🌟 Rapid Resolution SLA' },
    { rank: 3, ward: 'Ward 104', name: 'Lajpat Nagar & Defence Colony', healthScore: 79, resolvedPct: '81%', activeCitizens: 412, badge: '🛡️ Highest Citizen Engagement' },
    { rank: 4, ward: 'Ward 105', name: 'Mayur Vihar & Akshardham', healthScore: 74, resolvedPct: '76%', activeCitizens: 195, badge: '🌱 Active Volunteer Hub' },
    { rank: 5, ward: 'Ward 103', name: 'Karol Bagh & Pusa Road', healthScore: 72, resolvedPct: '73%', activeCitizens: 245, badge: '⚡ High Density Response' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
          <SparklesIcon size={12} />
          Civic Gamification & Karma
        </div>
        <h1 className="text-3xl font-black text-slate-900 dark:text-white mt-1">
          Community Impact Leaderboard
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Celebrating active citizens and municipal wards driving verified civic improvements and cleanliness.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 text-xs font-bold gap-6">
        <button
          onClick={() => setActiveTab('citizens')}
          className={`pb-3 transition-colors ${
            activeTab === 'citizens'
              ? 'border-b-2 border-teal-600 text-teal-600 dark:text-teal-400'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          Top Citizen Champions
        </button>
        <button
          onClick={() => setActiveTab('wards')}
          className={`pb-3 transition-colors ${
            activeTab === 'wards'
              ? 'border-b-2 border-teal-600 text-teal-600 dark:text-teal-400'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          Ward Cleanliness & Health Rankings
        </button>
      </div>

      {activeTab === 'citizens' ? (
        <div className="space-y-6">
          <Card className="overflow-x-auto p-0">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 font-bold uppercase tracking-wider">
                <tr>
                  <th className="p-3.5 w-16 text-center">Rank</th>
                  <th className="p-3.5">Citizen Name</th>
                  <th className="p-3.5">Ward</th>
                  <th className="p-3.5">Verified Reports</th>
                  <th className="p-3.5">Badges Earned</th>
                  <th className="p-3.5 text-right">Civic Karma Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {TOP_CITIZENS.map(c => (
                  <tr
                    key={c.rank}
                    className={`hover:bg-slate-50/70 dark:hover:bg-slate-800/40 ${
                      c.name.includes('(You)') ? 'bg-teal-50/40 dark:bg-teal-950/20 font-bold' : ''
                    }`}
                  >
                    <td className="p-3.5 text-center font-extrabold text-sm text-slate-700 dark:text-slate-300">
                      {c.rank === 1 ? '🥇' : c.rank === 2 ? '🥈' : c.rank === 3 ? '🥉' : `#${c.rank}`}
                    </td>
                    <td className="p-3.5 font-bold text-slate-900 dark:text-white">
                      {c.name}
                    </td>
                    <td className="p-3.5 text-slate-500">
                      {c.ward}
                    </td>
                    <td className="p-3.5 font-semibold text-slate-700 dark:text-slate-300">
                      {c.reports} verified
                    </td>
                    <td className="p-3.5">
                      <div className="flex gap-1">
                        {c.badges.map(b => (
                          <span
                            key={b}
                            className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-900"
                          >
                            {b === 'clean_city_hero' ? '🏆 Hero' : b === 'eagle_eye' ? '🦅 Eagle Eye' : '🛡️ Guardian'}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="p-3.5 text-right font-extrabold text-teal-600 dark:text-teal-400 text-sm">
                      {c.points} pts
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {WARD_RANKINGS.map(w => (
              <Card key={w.ward} className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-teal-600 bg-teal-50 dark:bg-teal-950 px-2 py-0.5 rounded">
                    Rank #{w.rank}
                  </span>
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    {w.healthScore}/100 Score
                  </span>
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                    {w.ward}
                  </h3>
                  <p className="text-xs text-slate-500">{w.name}</p>
                </div>
                <div className="p-2 rounded bg-slate-50 dark:bg-slate-800 text-xs flex justify-between">
                  <span className="text-slate-500">Resolution Rate:</span>
                  <span className="font-bold text-emerald-600">{w.resolvedPct}</span>
                </div>
                <div className="text-[11px] font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 p-2 rounded border border-amber-200 dark:border-amber-900/40 text-center">
                  {w.badge}
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
