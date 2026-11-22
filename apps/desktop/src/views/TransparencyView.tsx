import React from 'react';
import { Card, StatCard, ShieldIcon, CheckCircleIcon } from '@cityfix/ui';

export default function TransparencyView() {
  const DEPTS = [
    { name: 'Road Maintenance & Infrastructure', budget: '₹14.2 Cr', resolved: 380, time: '28.4h', satisfaction: '4.7 / 5.0' },
    { name: 'Sanitation & Solid Waste Management', budget: '₹18.5 Cr', resolved: 510, time: '14.2h', satisfaction: '4.8 / 5.0' },
    { name: 'Electrical & Street Lighting', budget: '₹7.8 Cr', resolved: 290, time: '22.1h', satisfaction: '4.6 / 5.0' },
    { name: 'Jal Board / Water Supply', budget: '₹12.0 Cr', resolved: 340, time: '9.6h', satisfaction: '4.9 / 5.0' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-white">Municipal Transparency & Tax Scorecard</h1>
        <p className="text-xs text-slate-400">Public accountability, tax rupee utilization, and SLA compliance.</p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <StatCard
          title="Civic Budget Allocated"
          value="₹61.9 Cr"
          subtitle="FY 2024-25"
          icon={<ShieldIcon size={20} className="text-teal-400" />}
          className="bg-slate-900 border-slate-800 text-white"
        />
        <StatCard
          title="SLA Compliance"
          value="93.8%"
          subtitle="Resolved in window"
          icon={<CheckCircleIcon size={20} className="text-emerald-400" />}
          className="bg-slate-900 border-slate-800 text-white"
        />
        <StatCard
          title="Public Audits"
          value="100% Passed"
          subtitle="Zero open flags"
          icon={<CheckCircleIcon size={20} className="text-indigo-400" />}
          className="bg-slate-900 border-slate-800 text-white"
        />
      </div>

      <Card className="bg-slate-900 border-slate-800 p-0 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-bold uppercase">
            <tr>
              <th className="p-3.5">Department</th>
              <th className="p-3.5">Annual Budget</th>
              <th className="p-3.5">Verified Fixes</th>
              <th className="p-3.5">Turnaround</th>
              <th className="p-3.5 text-right">Citizen Rating</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {DEPTS.map(d => (
              <tr key={d.name} className="hover:bg-slate-800/40">
                <td className="p-3.5 font-bold text-white">{d.name}</td>
                <td className="p-3.5 text-slate-300 font-semibold">{d.budget}</td>
                <td className="p-3.5 text-emerald-400 font-bold">{d.resolved} issues</td>
                <td className="p-3.5 font-mono text-slate-400">{d.time}</td>
                <td className="p-3.5 text-right font-bold text-amber-400">★ {d.satisfaction}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
