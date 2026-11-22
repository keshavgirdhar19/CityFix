'use client';

import React, { useEffect, useState } from 'react';
import { apiClient } from '@cityfix/api-client';
import { AnalyticsData } from '@cityfix/types';
import {
  ShieldIcon,
  CheckCircleIcon,
  ClockIcon,
  SparklesIcon,
  StatCard,
  Card,
} from '@cityfix/ui';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from 'recharts';

const PIE_COLORS = ['#EF4444', '#F59E0B', '#3B82F6', '#10B981', '#8B5CF6', '#EC4899', '#06B6D4'];

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
    apiClient.getAnalytics().then(res => setData(res));
  }, []);

  if (!data || !isClient) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center text-slate-500">
        Loading real-time civic analytics...
      </div>
    );
  }

  const categoryChartData = Object.entries(data.category_breakdown).map(([name, count]) => ({
    name: name.replace('_', ' ').toUpperCase(),
    count,
  }));

  const severityChartData = Object.entries(data.severity_breakdown).map(([name, count]) => ({
    name: name.toUpperCase(),
    count,
  }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-black text-slate-900 dark:text-white">
          CityFix Civic Analytics & Performance Dashboard
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          Transparent metrics on municipal issue resolution, category distribution, response times, and ward infrastructure health.
        </p>
      </div>

      {/* Top Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Complaints"
          value={data.total_complaints}
          subtitle="Processed this quarter"
          icon={<ShieldIcon size={22} className="text-teal-500" />}
        />
        <StatCard
          title="In Progress"
          value={data.in_progress_complaints}
          subtitle="Crews on ground"
          icon={<ClockIcon size={22} className="text-amber-500" />}
        />
        <StatCard
          title="Resolved"
          value={data.resolved_complaints}
          subtitle="Verified by citizens"
          icon={<CheckCircleIcon size={22} className="text-emerald-500" />}
          trend={{ value: '88% rate', positive: true }}
        />
        <StatCard
          title="Avg Turnaround"
          value={`${data.avg_resolution_days} Days`}
          subtitle="Target SLA: 2.0 days"
          icon={<SparklesIcon size={22} className="text-indigo-500" />}
          trend={{ value: '-0.4d faster', positive: true }}
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Monthly Trend Chart */}
        <Card className="space-y-4">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white">
            Monthly Complaint Velocity vs Resolution
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.monthly_trends}>
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip />
                <Legend />
                <Bar dataKey="reported" fill="#6366F1" name="Reported" radius={[4, 4, 0, 0]} />
                <Bar dataKey="resolved" fill="#14B8A6" name="Resolved" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Category Breakdown */}
        <Card className="space-y-4">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white">
            Issue Category Distribution
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryChartData}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  dataKey="count"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {categoryChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Hourly Activity */}
        <Card className="space-y-4">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white">
            Citizen Reporting Activity by Time of Day
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.hourly_activity}>
                <XAxis dataKey="hour" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke="#0D9488"
                  strokeWidth={3}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Severity Distribution */}
        <Card className="space-y-4">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white">
            Severity Classification Breakdown
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={severityChartData} layout="vertical">
                <XAxis type="number" stroke="#94a3b8" fontSize={11} />
                <YAxis dataKey="name" type="category" stroke="#94a3b8" fontSize={11} />
                <Tooltip />
                <Bar dataKey="count" fill="#F59E0B" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Ward Health Table */}
      <Card className="space-y-4">
        <h3 className="font-bold text-sm text-slate-900 dark:text-white">
          Ward Health Index Scorecard
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-semibold uppercase">
                <th className="pb-3">Ward</th>
                <th className="pb-3">Zone</th>
                <th className="pb-3">Total Issues</th>
                <th className="pb-3">Resolved</th>
                <th className="pb-3">Pending</th>
                <th className="pb-3">Active Citizens</th>
                <th className="pb-3 text-right">Infrastructure Health Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.ward_health.map(w => (
                <tr key={w.ward} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 font-bold text-slate-900 dark:text-white">
                    {w.ward} - {w.name}
                  </td>
                  <td className="py-3 text-slate-500">{w.zone}</td>
                  <td className="py-3 font-semibold">{w.total_issues}</td>
                  <td className="py-3 text-emerald-600 font-bold">{w.resolved_issues}</td>
                  <td className="py-3 text-amber-600 font-bold">{w.pending_issues}</td>
                  <td className="py-3 text-slate-600 dark:text-slate-300">{w.active_citizens}</td>
                  <td className="py-3 text-right font-black text-teal-600 text-sm">
                    {w.health_score} / 100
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
