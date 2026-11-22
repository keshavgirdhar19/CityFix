'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiClient } from '@cityfix/api-client';
import { Complaint, IssueStatus, AuditLog } from '@cityfix/types';
import { exportComplaintsToCSV, formatDate, timeAgo } from '@cityfix/shared';
import {
  ShieldIcon,
  FilterIcon,
  SearchIcon,
  DownloadIcon,
  CheckCircleIcon,
  AlertTriangleIcon,
  CategoryBadge,
  SeverityBadge,
  StatusBadge,
  Button,
  Card,
  StatCard,
} from '@cityfix/ui';

export default function AdminPage() {
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean | null>(null);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'complaints' | 'duplicates' | 'audit_logs'>('complaints');
  const [loading, setLoading] = useState(false);

  // Bulk action state
  const [bulkStatus, setBulkStatus] = useState<IssueStatus>('in_progress');

  // Audit logs state
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([
    {
      id: 'log-1',
      user_id: 'adm-1',
      user_name: 'Chief Commissioner Verma',
      user_role: 'admin',
      action: 'STATUS_UPDATED',
      entity_type: 'complaint',
      entity_id: 'CFX-DEL-2024-0104',
      details: { from: 'in_progress', to: 'resolved', notes: 'Pipeline segment replaced' },
      created_at: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
    },
    {
      id: 'log-2',
      user_id: 'adm-1',
      user_name: 'Chief Commissioner Verma',
      user_role: 'admin',
      action: 'OFFICER_ASSIGNED',
      entity_type: 'complaint',
      entity_id: 'CFX-DEL-2024-0101',
      details: { officer: 'Er. Rajesh Sharma', department: 'Road Maintenance' },
      created_at: new Date(Date.now() - 6 * 3600 * 1000).toISOString(),
    },
    {
      id: 'log-3',
      user_id: 'adm-1',
      user_name: 'Chief Commissioner Verma',
      user_role: 'admin',
      action: 'AI_DUPLICATE_MERGE',
      entity_type: 'complaint',
      entity_id: 'CFX-DEL-2024-0102',
      details: { merged_with: 'CFX-DEL-2024-0098', confidence: 0.94 },
      created_at: new Date(Date.now() - 14 * 3600 * 1000).toISOString(),
    },
  ]);

  useEffect(() => {
    async function checkServerAuth() {
      try {
        const res = await fetch('/api/admin/verify');
        if (res.ok) {
          setIsAdminAuthenticated(true);
          loadData();
        } else {
          setIsAdminAuthenticated(false);
          sessionStorage.removeItem('CITYFIX_ADMIN_AUTH');
          localStorage.removeItem('CITYFIX_ADMIN_AUTH');
        }
      } catch {
        setIsAdminAuthenticated(false);
      }
    }
    checkServerAuth();
  }, [filterStatus, filterCategory]);

  const handleAdminLogout = async () => {
    try {
      await fetch('/api/admin/logout', { method: 'POST' });
    } catch {
      // Ignore
    }
    sessionStorage.removeItem('CITYFIX_ADMIN_AUTH');
    localStorage.removeItem('CITYFIX_ADMIN_AUTH');
    apiClient.setCurrentUserRole('citizen');
    window.location.href = '/login?role=admin';
  };

  const loadData = async () => {
    setLoading(true);
    const data = await apiClient.getComplaints({
      status: filterStatus as any,
      category: filterCategory as any,
      searchQuery: searchQuery || undefined,
    });
    setComplaints(data);
    setLoading(false);
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(complaints.map(c => c.id));
    } else {
      setSelectedIds([]);
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleApplyBulkStatus = async () => {
    if (selectedIds.length === 0) return;
    setLoading(true);

    for (const id of selectedIds) {
      await apiClient.updateComplaintStatus(id, bulkStatus, 'Bulk updated by Chief Commissioner');
    }

    const updated = await apiClient.getComplaints();
    setComplaints(updated);
    setSelectedIds([]);
    setLoading(false);
    alert(`Successfully updated ${selectedIds.length} complaints to "${bulkStatus}" status!`);
  };

  const handleExportCSV = () => {
    const csvContent = exportComplaintsToCSV(complaints);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `cityfix_complaints_export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (isAdminAuthenticated === false) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
        <Card className="max-w-md w-full p-8 text-center space-y-5 border-amber-500/30">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto text-3xl">
            🔒
          </div>
          <h2 className="text-xl font-black text-slate-900 dark:text-white">
            Administrative Access Restricted
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            This console is reserved exclusively for verified municipal officers and commissioners. Please authenticate with your official administrator username and password to proceed.
          </p>
          <div className="pt-2">
            <Link
              href="/login?role=admin"
              className="inline-flex w-full items-center justify-center py-2.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-md transition-all"
            >
              🔐 Log In as Municipal Administrator
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
            <ShieldIcon size={12} />
            Municipal Administration Console
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mt-1">
            CityFix Administrator Dashboard
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Central command for complaint triage, department allocation, duplicate review, and municipal audit logs.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 text-xs font-bold"
          >
            <DownloadIcon size={14} />
            Export Complaints (CSV)
          </Button>
          <Link
            href="/analytics"
            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-teal-600 hover:bg-teal-700 text-white"
          >
            View Ward Analytics →
          </Link>
          <button
            onClick={handleAdminLogout}
            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-600/10 hover:bg-rose-600/20 text-rose-600 dark:text-rose-400 border border-rose-500/20 transition-colors"
          >
            🚪 Logout Admin
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 text-xs font-bold gap-6">
        <button
          onClick={() => setActiveTab('complaints')}
          className={`pb-3 transition-colors ${
            activeTab === 'complaints'
              ? 'border-b-2 border-teal-600 text-teal-600 dark:text-teal-400'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          All Complaints ({complaints.length})
        </button>
        <button
          onClick={() => setActiveTab('duplicates')}
          className={`pb-3 transition-colors ${
            activeTab === 'duplicates'
              ? 'border-b-2 border-teal-600 text-teal-600 dark:text-teal-400'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          AI Duplicate Detection Queue (1 Candidate)
        </button>
        <button
          onClick={() => setActiveTab('audit_logs')}
          className={`pb-3 transition-colors ${
            activeTab === 'audit_logs'
              ? 'border-b-2 border-teal-600 text-teal-600 dark:text-teal-400'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          Administrative Audit Logs ({auditLogs.length})
        </button>
      </div>

      {activeTab === 'complaints' && (
        <div className="space-y-4">
          {/* Controls & Filter Bar */}
          <Card className="p-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
              <div className="flex flex-1 gap-2 w-full sm:w-auto">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Filter by keyword or tracking ID..."
                  className="text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 focus:outline-none w-full max-w-xs"
                />
                <select
                  value={filterStatus}
                  onChange={e => setFilterStatus(e.target.value)}
                  className="text-xs px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 focus:outline-none"
                >
                  <option value="all">All Statuses</option>
                  <option value="submitted">Submitted</option>
                  <option value="verified">Verified</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                </select>
                <Button size="sm" variant="secondary" onClick={loadData}>
                  Filter
                </Button>
              </div>

              {/* Bulk Actions */}
              {selectedIds.length > 0 && (
                <div className="flex items-center gap-2 bg-teal-50 dark:bg-teal-950 p-2 rounded-lg border border-teal-200 dark:border-teal-800 text-xs">
                  <span className="font-bold text-teal-900 dark:text-teal-200">
                    {selectedIds.length} selected:
                  </span>
                  <select
                    value={bulkStatus}
                    onChange={e => setBulkStatus(e.target.value as IssueStatus)}
                    className="text-xs px-2 py-1 rounded border border-teal-300 dark:border-teal-800 bg-white dark:bg-slate-900"
                  >
                    <option value="verified">Mark Verified</option>
                    <option value="in_progress">Mark In Progress</option>
                    <option value="resolved">Mark Resolved</option>
                    <option value="rejected">Mark Rejected</option>
                  </select>
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={handleApplyBulkStatus}
                    className="bg-teal-600 hover:bg-teal-700 py-1"
                  >
                    Apply Bulk Status
                  </Button>
                </div>
              )}
            </div>
          </Card>

          {/* Table */}
          <Card className="overflow-x-auto p-0">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 font-bold uppercase tracking-wider">
                <tr>
                  <th className="p-3.5 w-10">
                    <input
                      type="checkbox"
                      onChange={handleSelectAll}
                      checked={selectedIds.length === complaints.length && complaints.length > 0}
                    />
                  </th>
                  <th className="p-3.5">Tracking ID</th>
                  <th className="p-3.5">Issue Title</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5">Severity</th>
                  <th className="p-3.5">Ward / Address</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Assigned Officer</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {complaints.map(item => (
                  <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="p-3.5">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(item.id)}
                        onChange={() => toggleSelectOne(item.id)}
                      />
                    </td>
                    <td className="p-3.5 font-mono font-bold text-teal-600">
                      {item.tracking_id}
                    </td>
                    <td className="p-3.5 font-semibold text-slate-900 dark:text-white max-w-xs truncate">
                      {item.title}
                    </td>
                    <td className="p-3.5">
                      <CategoryBadge category={item.category} />
                    </td>
                    <td className="p-3.5">
                      <SeverityBadge severity={item.severity} />
                    </td>
                    <td className="p-3.5 text-slate-500 max-w-xs truncate">
                      {item.location.ward} • {item.location.address}
                    </td>
                    <td className="p-3.5">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="p-3.5 text-slate-600 dark:text-slate-300">
                      {item.assigned_officer_name || (
                        <span className="text-slate-400 italic">Unassigned</span>
                      )}
                    </td>
                    <td className="p-3.5 text-right space-x-1">
                      <Link
                        href={`/complaints/${item.id}`}
                        className="px-2 py-1 rounded text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300"
                      >
                        Inspect
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {/* AI Duplicates Tab */}
      {activeTab === 'duplicates' && (
        <Card className="space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
            <AlertTriangleIcon size={18} className="text-amber-500" />
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
              Potential Duplicate Complaints Identified by AI Proximity Clustering
            </h3>
          </div>

          <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/20 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-900 dark:text-amber-200">
                92% AI Similarity Match Found
              </span>
              <span className="text-[11px] font-mono text-slate-500">
                Distance: 45 meters apart
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] uppercase font-bold text-slate-400">Master Record</span>
                <p className="font-bold text-teal-600">CFX-DEL-2024-0101</p>
                <p className="font-semibold text-slate-900 dark:text-white mt-1">
                  Severe Craters on Ring Road near Moolchand Underpass
                </p>
                <p className="text-slate-500 text-[11px] mt-1">Status: in_progress • 48 upvotes</p>
              </div>

              <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] uppercase font-bold text-slate-400">New Candidate</span>
                <p className="font-bold text-amber-600">CFX-DEL-2024-0109</p>
                <p className="font-semibold text-slate-900 dark:text-white mt-1">
                  Big hole on Ring Road Moolchand exit road
                </p>
                <p className="text-slate-500 text-[11px] mt-1">Status: submitted • 1 upvote</p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button size="sm" variant="outline">
                Keep Separate
              </Button>
              <Button size="sm" variant="primary" className="bg-amber-600 hover:bg-amber-700">
                Merge into Master (Transfer +1 Upvote)
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Audit Logs Tab */}
      {activeTab === 'audit_logs' && (
        <Card className="space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
              Immutable Governance & Operational Audit Logs
            </h3>
            <span className="text-xs text-slate-400">
              Captures all status transitions, crew reassignments, and administrative actions
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-semibold uppercase">
                  <th className="pb-3">Timestamp</th>
                  <th className="pb-3">Admin / Officer</th>
                  <th className="pb-3">Action</th>
                  <th className="pb-3">Target Entity</th>
                  <th className="pb-3">Details / Audit Metadata</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {auditLogs.map(log => (
                  <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 font-mono text-slate-500">
                      {formatDate(log.created_at)}
                    </td>
                    <td className="py-3 font-bold text-slate-800 dark:text-slate-200">
                      {log.user_name}
                    </td>
                    <td className="py-3 font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                      {log.action}
                    </td>
                    <td className="py-3 font-mono text-teal-600">
                      {log.entity_id}
                    </td>
                    <td className="py-3 text-slate-600 dark:text-slate-400 font-mono text-[11px]">
                      {JSON.stringify(log.details)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
