import React, { useEffect, useState } from 'react';
import { apiClient } from '@cityfix/api-client';
import { Complaint } from '@cityfix/types';
import {
  ShieldIcon,
  SparklesIcon,
  AlertTriangleIcon,
  CheckCircleIcon,
  ClockIcon,
  StatCard,
  StatusBadge,
  CategoryBadge,
  Card,
  Button,
} from '@cityfix/ui';
import { exportDesktopCSV, printDesktopReport } from '../services/desktopExport';

export default function OverviewView({ onNavigate }: { onNavigate: (view: string) => void }) {
  const [complaints, setComplaints] = useState<Complaint[]>([]);

  useEffect(() => {
    apiClient.getComplaints().then(data => setComplaints(data));
  }, []);

  const total = complaints.length;
  const inProgress = complaints.filter(c => c.status === 'in_progress').length;
  const resolved = complaints.filter(c => c.status === 'resolved').length;
  const critical = complaints.filter(c => c.severity === 'critical' && c.status !== 'resolved').length;

  const handleRemove = async (id: string) => {
    if (!window.confirm('Remove this resolved problem from map and database?')) return;
    await apiClient.deleteComplaint(id);
    setComplaints(prev => prev.filter(c => c.id !== id && c.tracking_id !== id));
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-800 to-teal-950 border border-slate-800 flex items-center justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-teal-500/10 text-teal-400 border border-teal-500/20 mb-2">
            <ShieldIcon size={12} />
            CityFix Citizen Operations Hub
          </div>
          <h1 className="text-2xl font-black text-white">
            Civic Safety & Navigation Center
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-xl">
            Pin problems onto the live persistent map, redirect immediately to the nearest hospitals or police stations, and remove issues once fixed.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => exportDesktopCSV(complaints)}
            className="text-xs border-slate-700 hover:bg-slate-800 text-slate-200"
          >
            Export CSV
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => printDesktopReport(complaints)}
            className="text-xs border-slate-700 hover:bg-slate-800 text-slate-200"
          >
            Print PDF Report
          </Button>
          <Button
            size="sm"
            variant="primary"
            onClick={() => onNavigate('reporting')}
            className="text-xs bg-teal-600 hover:bg-teal-700 text-white font-bold"
          >
            + New Issue Report
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-4 gap-4">
        <StatCard
          title="Active Complaints"
          value={total}
          subtitle="Live shared server issues"
          icon={<ShieldIcon size={20} className="text-teal-400" />}
          className="bg-slate-900/90 border-slate-800 text-white"
        />
        <StatCard
          title="Critical Emergencies"
          value={critical}
          subtitle="High hazard priority"
          icon={<AlertTriangleIcon size={20} className="text-rose-500" />}
          className="bg-slate-900/90 border-slate-800 text-white"
        />
        <StatCard
          title="Crews in Field"
          value={inProgress}
          subtitle="Repair works underway"
          icon={<ClockIcon size={20} className="text-amber-400" />}
          className="bg-slate-900/90 border-slate-800 text-white"
        />
        <StatCard
          title="Resolved & Verified"
          value={resolved}
          subtitle="Photo-verified fixes"
          icon={<CheckCircleIcon size={20} className="text-emerald-400" />}
          className="bg-slate-900/90 border-slate-800 text-white"
        />
      </div>

      {/* Grid: Live Complaints Queue & Quick Actions */}
      <div className="grid grid-cols-12 gap-6">
        {/* Table (8 cols) */}
        <div className="col-span-8 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Live Priority Dispatch Queue
            </h3>
            <button
              onClick={() => onNavigate('city_map')}
              className="text-xs text-teal-400 hover:underline font-bold"
            >
              Open Live Map →
            </button>
          </div>

          <Card className="bg-slate-900/80 border-slate-800 overflow-x-auto p-0">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/60 border-b border-slate-800 text-slate-400 font-bold uppercase">
                <tr>
                  <th className="p-3">Tracking ID</th>
                  <th className="p-3">Title</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Severity</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {complaints.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-slate-500">
                      No active problems pinned in database. Click "+ New Issue Report" or open City Map to report an issue.
                    </td>
                  </tr>
                ) : (
                  complaints.map(c => (
                    <tr key={c.id} className="hover:bg-slate-800/40">
                      <td className="p-3 font-mono font-bold text-teal-400">
                        {c.tracking_id}
                      </td>
                      <td className="p-3 font-medium text-slate-200 max-w-xs truncate">
                        {c.title}
                      </td>
                      <td className="p-3">
                        <CategoryBadge category={c.category} />
                      </td>
                      <td className="p-3">
                        <span className="capitalize font-bold text-slate-300">
                          {c.severity}
                        </span>
                      </td>
                      <td className="p-3">
                        <StatusBadge status={c.status} />
                      </td>
                      <td className="p-3 text-right space-x-1">
                        <button
                          onClick={() => onNavigate('city_map')}
                          className="px-2 py-1 rounded text-xs bg-slate-800 hover:bg-slate-700 text-slate-300"
                        >
                          Map
                        </button>
                        <button
                          onClick={() => handleRemove(c.id)}
                          className="px-2 py-1 rounded text-xs bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white font-bold"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </Card>
        </div>

        {/* Quick Tools & Offline Status (4 cols) */}
        <div className="col-span-4 space-y-4">
          <Card className="bg-slate-900/80 border-slate-800 space-y-4 p-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Desktop Rapid Workflows
            </h3>
            <div className="space-y-2">
              <button
                onClick={() => onNavigate('ai_detect')}
                className="w-full text-left p-3 rounded-xl bg-slate-800/70 hover:bg-slate-800 border border-slate-700/60 transition-all text-xs space-y-1"
              >
                <div className="flex items-center gap-2 font-bold text-indigo-400">
                  <SparklesIcon size={14} /> Gemini Vision AI Inspection
                </div>
                <p className="text-[11px] text-slate-400">
                  Drop civic incident photo for instant classification and SLA estimate.
                </p>
              </button>

              <button
                onClick={() => onNavigate('drafts')}
                className="w-full text-left p-3 rounded-xl bg-slate-800/70 hover:bg-slate-800 border border-slate-700/60 transition-all text-xs space-y-1"
              >
                <div className="flex items-center gap-2 font-bold text-teal-400">
                  <ClockIcon size={14} /> Offline SQLite Drafts & Sync
                </div>
                <p className="text-[11px] text-slate-400">
                  Manage locally saved drafts and view cloud sync queue status.
                </p>
              </button>

              <button
                onClick={() => onNavigate('city_map')}
                className="w-full text-left p-3 rounded-xl bg-slate-800/70 hover:bg-slate-800 border border-slate-700/60 transition-all text-xs space-y-1"
              >
                <div className="flex items-center gap-2 font-bold text-amber-400">
                  <ShieldIcon size={14} /> GIS Spatial Layer
                </div>
                <p className="text-[11px] text-slate-400">
                  Inspect live issue clusters and road surface damage hotspots.
                </p>
              </button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
