import { useQuery } from '@tanstack/react-query';
import { Loader2, WifiOff } from 'lucide-react';
import { Api } from '@/api/endpoints';
import { cn } from '@/lib/utils';

const healthQuery = {
  queryKey: ['health'],
  queryFn: Api.health,
  retry: (count: number) => count < 30,
  retryDelay: 3000,
  refetchInterval: 60_000,
  refetchOnWindowFocus: false,
} as const;

/**
 * The free Render instance sleeps after 15 min idle; the first request can take ~60 s.
 * Call GET /v1/health on load and show a banner until it answers.
 */
export function HealthBanner() {
  const { data, isPending, isError } = useQuery(healthQuery);
  if (data && !isError) return null;
  if (!isPending && !isError) return null;
  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={cn(
        'flex items-center justify-center gap-2 border-b px-4 py-2 text-sm font-medium',
        isError
          ? 'bg-destructive/10 text-destructive'
          : 'bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200',
      )}
    >
      {isError ? (
        <>
          <WifiOff className="size-4" /> Cannot reach the Nomo server. Retrying…
        </>
      ) : (
        <>
          <Loader2 className="size-4 animate-spin" /> Waking the server… the first request can take about a minute.
        </>
      )}
    </div>
  );
}

/** Small connection indicator for the header. */
export function ServerStatus() {
  const { data, isError, isPending } = useQuery(healthQuery);
  const ok = !!data && !isError;
  return (
    <span className="hidden items-center gap-2 text-sm text-muted-foreground sm:inline-flex" title="Backend status and rules version">
      <span className="relative flex size-2">
        {ok && <span className="live-ping absolute inline-flex size-full rounded-full bg-success opacity-60" />}
        <span className={cn('relative inline-flex size-2 rounded-full', ok ? 'bg-success' : isPending ? 'bg-warning' : 'bg-danger')} />
      </span>
      {ok ? <span className="tabular">Live · sync v{data.sync_version}</span> : isPending ? 'Connecting…' : 'Offline'}
    </span>
  );
}
