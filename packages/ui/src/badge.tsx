import React from 'react';
import { CivicCategory, IssueSeverity, IssueStatus } from '@cityfix/types';
import { CIVIC_CATEGORIES, SEVERITY_CONFIG, STATUS_CONFIG } from '@cityfix/shared';

export const CategoryBadge: React.FC<{ category: CivicCategory; className?: string }> = ({
  category,
  className = '',
}) => {
  const meta = CIVIC_CATEGORIES[category] || { name: category, color: '#6B7280' };
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700 ${className}`}
    >
      <span
        className="w-2 h-2 rounded-full"
        style={{ backgroundColor: meta.color }}
      />
      {meta.name}
    </span>
  );
};

export const SeverityBadge: React.FC<{ severity: IssueSeverity; className?: string }> = ({
  severity,
  className = '',
}) => {
  const conf = SEVERITY_CONFIG[severity] || SEVERITY_CONFIG.medium;
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold border ${conf.badgeClass} ${className}`}
    >
      {conf.label}
    </span>
  );
};

export const StatusBadge: React.FC<{ status: IssueStatus; className?: string }> = ({
  status,
  className = '',
}) => {
  const conf = STATUS_CONFIG[status] || STATUS_CONFIG.submitted;
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${conf.badgeClass} ${className}`}
    >
      {conf.label}
    </span>
  );
};
