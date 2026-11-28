import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { ago, ghanaTime } from '@/lib/format';

/** Ghana time (UTC) plus "x minutes ago"; re-renders every 30 s. */
export function TimeAgo({ iso, stacked = false, className }: { iso: string | null | undefined; stacked?: boolean; className?: string }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 30_000);
    return () => clearInterval(t);
  }, []);
  if (!iso) return <span className="text-muted-foreground">—</span>;
  return (
    <span className={cn(stacked ? 'flex flex-col leading-tight' : 'whitespace-nowrap', className)} title={`${iso} (Ghana time = UTC)`}>
      <span className="tabular">{ghanaTime(iso)}</span>
      <span className={cn('text-muted-foreground', stacked ? 'text-xs' : 'ml-1.5')}>{ago(iso)}</span>
    </span>
  );
}
