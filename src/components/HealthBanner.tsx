import { useQuery } from '@tanstack/react-query';
import { Api } from '../api/endpoints';

/**
 * The free Render instance sleeps after 15 min idle; the first request can take ~60 s.
 * Call GET /v1/health on load and show a banner until it answers.
 */
export function HealthBanner() {
  const { data, isPending, isError, failureCount } = useQuery({
    queryKey: ['health'],
    queryFn: Api.health,
    retry: (count) => count < 30,
    retryDelay: 3000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: false,
  });

  if (data && !isError) return null;
  if (isError) {
    return (
      <div className="banner banner-error" role="alert">
        Cannot reach the Nomo server. Check your connection; retrying…
      </div>
    );
  }
  if (isPending) {
    return (
      <div className="banner banner-wake" role="status">
        <span className="spinner" aria-hidden /> Waking the server… the first request can take about a minute.
        {failureCount > 0 && <span className="muted"> (attempt {failureCount + 1})</span>}
      </div>
    );
  }
  return null;
}

export function useSyncVersion() {
  const { data } = useQuery({ queryKey: ['health'], queryFn: Api.health, enabled: false });
  return data?.sync_version;
}
