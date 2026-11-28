import React from 'react';
import { Card } from '@cityfix/ui';

export default function LeaderboardView() {
  const TOP_CITIZENS = [
    { rank: 1, username: 'vikram_j', points: 1420, reports: 28 },
    { rank: 2, username: 'ananya_v', points: 1180, reports: 22 },
    { rank: 3, username: 'priya_s', points: 890, reports: 19 },
    { rank: 4, username: 'arjun_m', points: 340, reports: 7 },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-white">Civic Karma Leaderboard</h1>
        <p className="text-xs text-slate-400">
          Rankings for civic contributions, verified reports, and volunteer participation.
        </p>
      </div>

      <Card className="bg-slate-900 border-slate-800 p-0 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-bold uppercase">
            <tr>
              <th className="p-3.5 w-16 text-center">Rank</th>
              <th className="p-3.5">Username</th>
              <th className="p-3.5">Verified Reports</th>
              <th className="p-3.5 text-right">Civic Karma Points</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {TOP_CITIZENS.map(c => (
              <tr key={c.rank} className="hover:bg-slate-800/40">
                <td className="p-3.5 text-center font-bold text-sm text-slate-300">
                  {c.rank === 1 ? '🥇' : c.rank === 2 ? '🥈' : c.rank === 3 ? '🥉' : `#${c.rank}`}
                </td>
                <td className="p-3.5 font-mono font-bold text-white">@{c.username}</td>
                <td className="p-3.5 text-slate-300 font-semibold">{c.reports} verified</td>
                <td className="p-3.5 text-right font-black text-teal-400 text-sm">{c.points} pts</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
