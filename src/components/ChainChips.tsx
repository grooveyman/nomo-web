import clsx from 'clsx';
import { itemKind, itemLabel, splitSignature } from '../lib/labels';

/** Renders a signature (A>B>C) or an item list as labelled chips, in order. */
export function ChainChips({
  signature,
  items,
  size = 'md',
}: {
  signature?: string | null;
  items?: readonly string[] | null;
  size?: 'sm' | 'md';
}) {
  const codes = items && items.length ? items : splitSignature(signature);
  if (!codes.length) return <span className="muted">—</span>;
  return (
    <span className={clsx('chips', size === 'sm' && 'chips-sm')} title={codes.join(' > ')}>
      {codes.map((c, i) => (
        <span key={`${c}-${i}`} className="chip-wrap">
          {i > 0 && (
            <span className="chip-arrow" aria-hidden>
              ›
            </span>
          )}
          <span className={clsx('chip', `chip-${itemKind(c)}`)}>{itemLabel(c)}</span>
        </span>
      ))}
    </span>
  );
}
