import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import type { Level, NumberStatus } from '@/api/types';
import { LEVEL_COLORS, STATUS_COLORS, STATUS_LABELS, humanize } from '@/lib/labels';

/** Quiet status pill: hairline border, coloured dot, neutral text. */
export function DotBadge({ color, children, className }: { color: string; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full border bg-background px-2.5 text-xs font-medium whitespace-nowrap text-foreground',
        className,
      )}
    >
      <span className="size-1.5 rounded-full" style={{ backgroundColor: color }} aria-hidden />
      {children}
    </span>
  );
}

/** Tinted pill for risk level — stronger signal than DotBadge. */
export function LevelBadge({ level, className }: { level: Level | null | undefined; className?: string }) {
  if (!level) return <span className="text-muted-foreground">—</span>;
  const color = LEVEL_COLORS[level];
  return (
    <span
      className={cn('inline-flex h-6 items-center rounded-md px-2 text-xs font-semibold tracking-wide whitespace-nowrap', className)}
      style={{ color, backgroundColor: `color-mix(in oklch, ${color} 12%, transparent)` }}
    >
      {level}
    </span>
  );
}

export function StatusBadge({ status }: { status: NumberStatus | null | undefined }) {
  if (!status) return <span className="text-muted-foreground">—</span>;
  return <DotBadge color={STATUS_COLORS[status]}>{STATUS_LABELS[status]}</DotBadge>;
}

const STATE_COLORS: Record<string, string> = {
  OPEN: '#2563EB', PENDING: '#D97706', APPROVED: '#16A34A', UPHELD: '#16A34A', REJECTED: '#6B7280',
  ACTIVE: '#16A34A', INACTIVE: '#6B7280',
};

export function StateBadge({ value }: { value: string }) {
  return <DotBadge color={STATE_COLORS[value] ?? '#6B7280'}>{humanize(value)}</DotBadge>;
}
