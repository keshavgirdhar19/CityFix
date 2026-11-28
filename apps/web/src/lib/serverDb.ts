import fs from 'fs';
import { AnalyticsData } from '@cityfix/types';
import { resolveDatabaseFile } from './jsonFileDb';
import { getDbComplaints } from './problemsDb';

export * from './problemsDb';
export * from './authDb';

// Remove deprecated unified DB file if present so problems & credentials remain cleanly separated
const legacyDbFile = resolveDatabaseFile('cityfix-db.json');
try {
  if (fs.existsSync(legacyDbFile)) {
    fs.unlinkSync(legacyDbFile);
  }
} catch {}

export async function getDbAnalytics(): Promise<AnalyticsData> {
  const list = await getDbComplaints();
  const total = list.length;
  const pending = list.filter(c => c.status === 'submitted').length;
  const in_progress = list.filter(
    c => c.status === 'in_progress' || c.status === 'verified'
  ).length;
  const resolved = list.filter(c => c.status === 'resolved').length;

  const catBreakdown: any = {};
  const sevBreakdown: any = { low: 0, medium: 0, high: 0, critical: 0 };

  for (const c of list) {
    catBreakdown[c.category] = (catBreakdown[c.category] || 0) + 1;
    sevBreakdown[c.severity] = (sevBreakdown[c.severity] || 0) + 1;
  }

  return {
    total_complaints: total,
    pending_complaints: pending,
    in_progress_complaints: in_progress,
    resolved_complaints: resolved,
    avg_resolution_days: total > 0 ? 1.5 : 0,
    category_breakdown: catBreakdown,
    severity_breakdown: sevBreakdown,
    monthly_trends: [{ month: 'Current', reported: total, resolved }],
    hourly_activity: [{ hour: 'Now', count: total }],
  };
}
