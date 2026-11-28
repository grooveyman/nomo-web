import type { Network } from '@/api/types';
import { NETWORK_LABELS, NETWORK_STYLES, isNetwork } from '@/lib/labels';
import { cn } from '@/lib/utils';

/** Brand-coloured network pill (MTN / Telecel / AT). Renders a dash (or nothing) when the network is unknown. */
export function NetworkBadge({
  network,
  className,
  fallback = '—',
}: {
  network: Network | string | null | undefined;
  className?: string;
  fallback?: string | null;
}) {
  if (!isNetwork(network)) return fallback ? <span className="text-muted-foreground">{fallback}</span> : null;
  const { bg, fg } = NETWORK_STYLES[network];
  return (
    <span
      className={cn(
        'inline-flex h-6 shrink-0 items-center rounded-md px-2 text-xs font-bold tracking-wide whitespace-nowrap ring-1 ring-black/10 ring-inset dark:ring-white/15',
        className,
      )}
      style={{ backgroundColor: bg, color: fg }}
      title={network === 'AIRTELTIGO' ? 'AirtelTigo (AT)' : NETWORK_LABELS[network]}
    >
      {NETWORK_LABELS[network]}
    </span>
  );
}
