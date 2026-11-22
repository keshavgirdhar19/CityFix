import React, { useEffect, useState } from 'react';
import { apiClient } from '@cityfix/api-client';
import { AnalyticsData } from '@cityfix/types';
import { Card, StatCard, ShieldIcon, CheckCircleIcon, ClockIcon, SparklesIcon } from '@cityfix/ui';

export default function AnalyticsView() {
  const [data, setData] = useState<AnalyticsData | null>(null);

  useEffect(() => {
    apiClient.getAnalytics().then(res => setData(res));
  }, []);

  if (!data) return <div className="text-slate-500 text-xs">Loading analytics...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-white">Civic Analytics & Resolution Velocity</h1>
        <p className="text-xs text-slate-400">
          Real-time metrics on turnaround times, category breakdown, and ward infrastructure health.
        </p>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <StatCard
          title="Total Complaints"
          value={data.total_complaints}
          subtitle="Processed this quarter"
          icon={<ShieldIcon size={20} className="text-teal-400" />}
          className="bg-slate-900 border-slate-800 text-white"
        />
        <StatCard
          title="In Progress"
          value={data.in_progress_complaints}
          subtitle="Crews on ground"
          icon={<ClockIcon size={20} className="text-amber-400" />}
          className="bg-slate-900 border-slate-800 text-white"
        />
        <StatCard
          title="Resolved"
          value={data.resolved_complaints}
          subtitle="Verified by citizens"
          icon={<CheckCircleIcon size={20} className="text-emerald-400" />}
          className="bg-slate-900 border-slate-800 text-white"
        />
        <StatCard
          title="Avg Turnaround"
          value={`${data.avg_resolution_days} Days`}
          subtitle="SLA Compliance 94%"
          icon={<SparklesIcon size={20} className="text-indigo-400" />}
          className="bg-slate-900 border-slate-800 text-white"
        />
      </div>

      <Card className="bg-slate-900 border-slate-800 p-0 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-bold uppercase">
            <tr>
              <th className="p-3.5">Ward Jurisdiction</th>
              <th className="p-3.5">Zone</th>
              <th className="p-3.5">Total Issues</th>
              <th className="p-3.5">Resolved</th>
              <th className="p-3.5">Pending</th>
              <th className="p-3.5 text-right">Infrastructure Health Score</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {data.ward_health.map(w => (
              <tr key={w.ward} className="hover:bg-slate-800/40">
                <td className="p-3.5 font-bold text-white">{w.ward} — {w.name}</td>
                <td className="p-3.5 text-slate-400">{w.zone}</td>
                <td className="p-3.5 font-semibold text-slate-300">{w.total_issues}</td>
                <td className="p-3.5 text-emerald-400 font-bold">{w.resolved_issues}</td>
                <td className="p-3.5 text-amber-400 font-bold">{w.pending_issues}</td>
                <td className="p-3.5 text-right font-black text-teal-400 text-sm">{w.health_score} / 100</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
