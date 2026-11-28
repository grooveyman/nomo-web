import type { ReactNode } from 'react';
import type { Level, NumberStatus } from '../api/types';
import { LEVEL_COLORS, STATUS_COLORS, STATUS_LABELS, humanize } from '../lib/labels';

export function Badge({ color, children }: { color: string; children: ReactNode }) {
  return (
    <span className="badge" style={{ ['--badge' as string]: color }}>
      {children}
    </span>
  );
}

export function LevelBadge({ level }: { level: Level | null | undefined }) {
  if (!level) return <span className="muted">—</span>;
  return <Badge color={LEVEL_COLORS[level]}>{level}</Badge>;
}

export function StatusBadge({ status }: { status: NumberStatus | null | undefined }) {
  if (!status) return <span className="muted">—</span>;
  return <Badge color={STATUS_COLORS[status]}>{STATUS_LABELS[status]}</Badge>;
}

const GENERIC: Record<string, string> = {
  OPEN: '#2563EB', PENDING: '#D97706', APPROVED: '#16A34A', UPHELD: '#16A34A', REJECTED: '#6B7280',
  ACTIVE: '#16A34A', INACTIVE: '#6B7280',
};

export function StateBadge({ value }: { value: string }) {
  return <Badge color={GENERIC[value] ?? '#6B7280'}>{humanize(value)}</Badge>;
}
