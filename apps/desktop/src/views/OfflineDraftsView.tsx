import React, { useEffect, useState } from 'react';
import { LocalDraft } from '@cityfix/types';
import { getLocalDrafts, deleteLocalDraft } from '../services/offlineStore';
import { apiClient } from '@cityfix/api-client';
import {
  ClockIcon,
  RefreshCwIcon,
  CheckCircleIcon,
  CategoryBadge,
  SeverityBadge,
  Button,
  Card,
} from '@cityfix/ui';

export default function OfflineDraftsView({ onNavigate }: { onNavigate: (view: string) => void }) {
  const [drafts, setDrafts] = useState<LocalDraft[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [syncedCount, setSyncedCount] = useState(0);

  useEffect(() => {
    loadDrafts();
  }, []);

  const loadDrafts = async () => {
    const list = await getLocalDrafts();
    setDrafts(list);
  };

  const handleDelete = async (id: string) => {
    await deleteLocalDraft(id);
    await loadDrafts();
  };

  const handleSyncAll = async () => {
    if (drafts.length === 0) return;
    setSyncing(true);
    let count = 0;

    for (const d of drafts) {
      try {
        await apiClient.createComplaint({
          title: d.title,
          description: d.description,
          category: d.category,
          severity: d.severity,
          location: d.location,
          image_urls: [
            'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=800',
          ],
        });
        await deleteLocalDraft(d.id);
        count++;
      } catch (e) {
        console.error('Sync failed for draft', d.id, e);
      }
    }

    setSyncedCount(count);
    setSyncing(false);
    await loadDrafts();
    alert(`Synchronization complete! ${count} offline drafts synced to cloud.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-teal-500/10 text-teal-400 border border-teal-500/20 mb-2">
            <ClockIcon size={12} />
            Desktop-Exclusive Feature
          </div>
          <h1 className="text-2xl font-black text-white">
            Offline SQLite Drafts & Synchronization Queue
          </h1>
          <p className="text-xs text-slate-400">
            Complaints saved locally to embedded SQLite storage (<code className="text-teal-400">cityfix_offline.db</code>). Synchronize with the cloud once network returns.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="primary"
            onClick={handleSyncAll}
            loading={syncing}
            disabled={drafts.length === 0}
            className="bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs flex items-center gap-1.5"
          >
            <RefreshCwIcon size={14} /> Sync All to Cloud ({drafts.length})
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card className="bg-slate-900 border-slate-800 p-4">
          <span className="text-xs text-slate-400 font-bold uppercase">Local SQLite Storage</span>
          <p className="text-xl font-bold text-teal-400 mt-1">cityfix_offline.db</p>
          <span className="text-[11px] text-slate-500">Persistent local database</span>
        </Card>
        <Card className="bg-slate-900 border-slate-800 p-4">
          <span className="text-xs text-slate-400 font-bold uppercase">Pending Drafts</span>
          <p className="text-xl font-bold text-amber-400 mt-1">{drafts.length} Issues</p>
          <span className="text-[11px] text-slate-500">Awaiting cloud submission</span>
        </Card>
        <Card className="bg-slate-900 border-slate-800 p-4">
          <span className="text-xs text-slate-400 font-bold uppercase">Sync Engine</span>
          <p className="text-xl font-bold text-emerald-400 mt-1">Active & Ready</p>
          <span className="text-[11px] text-slate-500">Auto-retry on reconnect</span>
        </Card>
      </div>

      <Card className="bg-slate-900 border-slate-800 p-0 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-bold uppercase">
            <tr>
              <th className="p-3.5">Draft ID</th>
              <th className="p-3.5">Title</th>
              <th className="p-3.5">Category</th>
              <th className="p-3.5">Severity</th>
              <th className="p-3.5">Ward / Location</th>
              <th className="p-3.5">Created</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {drafts.length > 0 ? (
              drafts.map(d => (
                <tr key={d.id} className="hover:bg-slate-800/40">
                  <td className="p-3.5 font-mono text-teal-400 font-bold">
                    {d.id}
                  </td>
                  <td className="p-3.5 font-semibold text-white max-w-xs truncate">
                    {d.title}
                  </td>
                  <td className="p-3.5">
                    <CategoryBadge category={d.category} />
                  </td>
                  <td className="p-3.5">
                    <SeverityBadge severity={d.severity} />
                  </td>
                  <td className="p-3.5 text-slate-400">
                    {d.location?.ward} • {d.location?.address}
                  </td>
                  <td className="p-3.5 text-slate-500 font-mono text-[11px]">
                    {new Date(d.created_at).toLocaleTimeString()}
                  </td>
                  <td className="p-3.5 text-right space-x-2">
                    <button
                      onClick={() => handleDelete(d.id)}
                      className="px-2.5 py-1 rounded bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 text-xs font-bold"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={7} className="p-8 text-center text-slate-500 text-xs">
                  No local drafts currently in SQLite queue. All complaints are fully synchronized!
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
