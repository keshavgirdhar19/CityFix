export function generateTrackingId(prefix = 'CFX'): string {
  const timestamp = Date.now().toString(36).toUpperCase().slice(-5);
  const random = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${timestamp}-${random}`;
}

export function formatDate(isoString: string): string {
  try {
    const d = new Date(isoString);
    return d.toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return isoString;
  }
}

export function timeAgo(isoString: string): string {
  try {
    const diff = (Date.now() - new Date(isoString).getTime()) / 1000;
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
    return formatDate(isoString);
  } catch {
    return isoString;
  }
}

export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

export function exportComplaintsToCSV(complaints: any[]): string {
  const headers = [
    'Tracking ID',
    'Title',
    'Category',
    'Severity',
    'Status',
    'Ward',
    'Address',
    'Reported At',
    'Upvotes',
    'Department',
  ];

  const rows = complaints.map(c => [
    `"${c.tracking_id || c.id}"`,
    `"${(c.title || '').replace(/"/g, '""')}"`,
    `"${c.category}"`,
    `"${c.severity}"`,
    `"${c.status}"`,
    `"${c.location?.ward || ''}"`,
    `"${(c.location?.address || '').replace(/"/g, '""')}"`,
    `"${c.created_at}"`,
    `"${c.upvotes || 0}"`,
    `"${c.department_name || ''}"`,
  ]);

  return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
}
