'use client';

import React from 'react';
import { Card, StatCard, CheckCircleIcon, ClockIcon, ShieldIcon } from '@cityfix/ui';

export default function TransparencyPage() {
  const DEPARTMENTS_DATA = [
    { name: 'Road Maintenance & Infrastructure', budget: '₹14.2 Cr', budgetSpent: '68%', issuesResolved: 380, avgHours: '28.4h', satisfaction: '4.7 / 5.0' },
    { name: 'Sanitation & Solid Waste Management', budget: '₹18.5 Cr', budgetSpent: '74%', issuesResolved: 510, avgHours: '14.2h', satisfaction: '4.8 / 5.0' },
    { name: 'Electrical & Street Lighting', budget: '₹7.8 Cr', budgetSpent: '58%', issuesResolved: 290, avgHours: '22.1h', satisfaction: '4.6 / 5.0' },
    { name: 'Jal Board / Water Supply', budget: '₹12.0 Cr', budgetSpent: '81%', issuesResolved: 340, avgHours: '9.6h', satisfaction: '4.9 / 5.0' },
    { name: 'Drainage & Sewerage Board', budget: '₹9.4 Cr', budgetSpent: '62%', issuesResolved: 215, avgHours: '19.8h', satisfaction: '4.4 / 5.0' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
          <ShieldIcon size={12} />
          Public Governance & Accountability
        </div>
        <h1 className="text-3xl font-black text-slate-900 dark:text-white mt-1">
          Municipal Transparency Dashboard
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Open municipal audit trail, public tax rupee allocation, real-time SLA compliance, and citizen satisfaction ratings.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Civic Budget Allocated"
          value="₹61.9 Cr"
          subtitle="Municipal Year 2024-25"
          icon={<ShieldIcon size={22} className="text-teal-500" />}
        />
        <StatCard
          title="Overall SLA Adherence"
          value="93.8%"
          subtitle="Resolved within statutory limits"
          icon={<CheckCircleIcon size={22} className="text-emerald-500" />}
        />
        <StatCard
          title="Public Audits Passed"
          value="100%"
          subtitle="No unresolved financial flags"
          icon={<CheckCircleIcon size={22} className="text-indigo-500" />}
        />
        <StatCard
          title="Avg Citizen Satisfaction"
          value="4.72 / 5"
          subtitle="Based on 1,840 verified ratings"
          icon={<ClockIcon size={22} className="text-amber-500" />}
        />
      </div>

      <Card className="space-y-4">
        <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
          Departmental Budget & Operational Performance Scorecard
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-semibold uppercase">
                <th className="pb-3">Department Division</th>
                <th className="pb-3">Annual Budget</th>
                <th className="pb-3">Budget Utilization</th>
                <th className="pb-3">Verified Fixes</th>
                <th className="pb-3">Average Turnaround</th>
                <th className="pb-3 text-right">Citizen Satisfaction</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {DEPARTMENTS_DATA.map(d => (
                <tr key={d.name} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3.5 font-bold text-slate-900 dark:text-white">
                    {d.name}
                  </td>
                  <td className="py-3.5 font-semibold text-slate-700 dark:text-slate-300">
                    {d.budget}
                  </td>
                  <td className="py-3.5">
                    <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300">
                      {d.budgetSpent}
                    </span>
                  </td>
                  <td className="py-3.5 font-bold text-emerald-600">
                    {d.issuesResolved} issues
                  </td>
                  <td className="py-3.5 font-mono text-slate-600 dark:text-slate-300">
                    {d.avgHours}
                  </td>
                  <td className="py-3.5 text-right font-bold text-amber-600">
                    ★ {d.satisfaction}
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
