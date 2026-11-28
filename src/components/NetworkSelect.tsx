import type { Network } from '@/api/types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { NETWORKS, NETWORK_LABELS, NETWORK_STYLES } from '@/lib/labels';
import { cn } from '@/lib/utils';

const ALL = 'ALL';

/** "All networks / MTN / Telecel / AT" picker. `undefined` means all networks. */
export function NetworkSelect({
  value,
  onChange,
  allLabel = 'All networks',
  className,
  disabled,
  label = 'Filter by network',
}: {
  value: Network | undefined;
  onChange: (v: Network | undefined) => void;
  allLabel?: string;
  className?: string;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <Select value={value ?? ALL} disabled={disabled} onValueChange={(v) => onChange(v === ALL ? undefined : (v as Network))}>
      <SelectTrigger className={cn('w-44', className)} aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>{allLabel}</SelectItem>
        {NETWORKS.map((n) => (
          <SelectItem key={n} value={n}>
            <span className="size-2.5 rounded-full ring-1 ring-black/10 dark:ring-white/20" style={{ backgroundColor: NETWORK_STYLES[n].bg }} aria-hidden />
            {NETWORK_LABELS[n]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
