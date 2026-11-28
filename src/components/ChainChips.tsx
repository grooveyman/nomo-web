import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { itemKind, itemLabel, splitSignature } from '@/lib/labels';

const KIND_DOT: Record<string, string> = {
  bait: 'bg-warning',
  caller: 'bg-info',
  action: 'bg-danger',
  mod: 'bg-muted-foreground',
};

/** Renders a signature (A>B>C) or an item list as labelled steps, in order. */
export function ChainChips({
  signature,
  items,
  size = 'md',
  className,
}: {
  signature?: string | null;
  items?: readonly string[] | null;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const codes = items && items.length ? items : splitSignature(signature);
  if (!codes.length) return <span className="text-muted-foreground">—</span>;
  return (
    <span className={cn('inline-flex flex-wrap items-center gap-1', className)} title={codes.join(' > ')}>
      {codes.map((c, i) => (
        <span key={`${c}-${i}`} className="inline-flex items-center gap-1">
          {i > 0 && <ChevronRight className="size-3.5 text-muted-foreground/70" aria-hidden />}
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-md border bg-muted/40 font-medium whitespace-nowrap text-foreground',
              size === 'sm' ? 'h-6 px-2 text-xs' : 'h-7 px-2.5 text-[0.8125rem]',
            )}
          >
            <span className={cn('size-1.5 rounded-full', KIND_DOT[itemKind(c)])} aria-hidden />
            {itemLabel(c)}
          </span>
        </span>
      ))}
    </span>
  );
}
