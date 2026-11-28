import React, { useEffect, useState } from 'react';
import { apiClient } from '@cityfix/api-client';
import { AnalyticsData } from '@cityfix/types';
import { StatCard, ShieldIcon, CheckCircleIcon, ClockIcon, SparklesIcon } from '@cityfix/ui';

export default function AnalyticsView() {
  const [data, setData] = useState<AnalyticsData | null>(null);

  useEffect(() => {
    apiClient.getAnalytics().then(res => setData(res));
  }, []);

  if (!data) return <div className="text-slate-500 text-xs">Loading analytics...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-white">Civic Analytics &amp; Resolution Velocity</h1>
        <p className="text-xs text-slate-400">
          Real-time metrics on turnaround times and live civic issue resolution.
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
    </div>
  );
}
