'use client';

import React from 'react';
import {
  SparklesIcon,
  Card,
} from '@cityfix/ui';

export default function LeaderboardPage() {
  const TOP_CITIZENS = [
    { rank: 1, username: 'vikram_j', points: 1420, badges: ['clean_city_hero', 'eagle_eye'], reports: 28 },
    { rank: 2, username: 'ananya_v', points: 1180, badges: ['clean_city_hero'], reports: 22 },
    { rank: 3, username: 'priya_s', points: 890, badges: ['eagle_eye', 'civic_guardian'], reports: 19 },
    { rank: 4, username: 'rahul_s', points: 310, badges: ['first_responder'], reports: 6 },
    { rank: 5, username: 'gurpreet_s', points: 280, badges: ['first_responder'], reports: 5 },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
          <SparklesIcon size={12} />
          Civic Gamification &amp; Karma
        </div>
        <h1 className="text-3xl font-black text-slate-900 dark:text-white mt-1">
          Community Impact Leaderboard
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Celebrating active citizens driving verified civic improvements and cleanliness.
        </p>
      </div>

      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 font-bold uppercase tracking-wider">
            <tr>
              <th className="p-3.5 w-16 text-center">Rank</th>
              <th className="p-3.5">Username</th>
              <th className="p-3.5">Verified Reports</th>
              <th className="p-3.5">Badges Earned</th>
              <th className="p-3.5 text-right">Civic Karma Points</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {TOP_CITIZENS.map(c => (
              <tr key={c.rank} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                <td className="p-3.5 text-center font-extrabold text-sm text-slate-700 dark:text-slate-300">
                  {c.rank === 1 ? '🥇' : c.rank === 2 ? '🥈' : c.rank === 3 ? '🥉' : `#${c.rank}`}
                </td>
                <td className="p-3.5 font-mono font-bold text-slate-900 dark:text-white">
                  @{c.username}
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
  );
}
