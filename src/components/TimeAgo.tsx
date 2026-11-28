import { useEffect, useState } from 'react';
import { ago, ghanaTime } from '../lib/format';

/** Ghana time (UTC) plus "x minutes ago"; re-renders every 30 s. */
export function TimeAgo({ iso, stacked = false }: { iso: string | null | undefined; stacked?: boolean }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 30_000);
    return () => clearInterval(t);
  }, []);
  if (!iso) return <span className="muted">—</span>;
  return (
    <span className={stacked ? 'time time-stacked' : 'time'} title={iso}>
      <span>{ghanaTime(iso)}</span>
      <span className="muted"> {ago(iso)}</span>
    </span>
  );
}
